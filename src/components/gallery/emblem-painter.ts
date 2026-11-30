import type { BufferAttribute, BufferGeometry, CanvasTexture, Mesh, RawShaderMaterial } from "three";

// The opening uses three raw shader programs and one glyph mask. Keep the lighting,
// postprocessing and general scene renderer in the later spine import.
type EmblemMesh = Mesh<BufferGeometry, RawShaderMaterial>;
export function createEmblemPainter(gl: WebGL2RenderingContext, ink: CanvasTexture) {
  const buffers: WebGLBuffer[] = [];
  const arrays: WebGLVertexArrayObject[] = [];
  const programs = new Map<string, WebGLProgram>();
  const texture = gl.createTexture();
  if (!texture) throw new Error("Cannot allocate the emblem glyph mask");
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  gl.enable(gl.BLEND);
  gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  let textureVersion = -1;
  function programFor(material: RawShaderMaterial) {
    const key = material.vertexShader + material.fragmentShader;
    const existing = programs.get(key);
    if (existing) return existing;
    const program = gl.createProgram();
    if (!program) throw new Error("Cannot allocate the emblem shader program");
    programs.set(key, program);
    for (const [type, source] of [[gl.VERTEX_SHADER, material.vertexShader], [gl.FRAGMENT_SHADER, material.fragmentShader]] as const) {
      const shader = gl.createShader(type);
      if (!shader) throw new Error("Cannot allocate the emblem shader");
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error("Cannot link the emblem shaders: " + gl.getProgramInfoLog(program));
    }
    return program;
  }
  function upload(target: number, attribute: BufferAttribute) {
    const buffer = gl.createBuffer();
    if (!buffer) throw new Error("Cannot allocate the emblem buffer");
    buffers.push(buffer);
    gl.bindBuffer(target, buffer);
    gl.bufferData(target, attribute.array, attribute.usage);
    return buffer;
  }
  function pass(mesh: EmblemMesh, twoSided = false) {
    const { geometry, material } = mesh;
    const program = programFor(material);
    const vao = gl.createVertexArray();
    if (!vao) throw new Error("Cannot allocate the emblem vertex array");
    arrays.push(vao);
    gl.bindVertexArray(vao);
    const dynamic: { attribute: BufferAttribute; buffer: WebGLBuffer; version: number }[] = [];
    for (const [name, attr] of Object.entries(geometry.attributes)) {
      const loc = gl.getAttribLocation(program, name);
      if (loc < 0) continue;
      const attribute = attr as BufferAttribute;
      const buffer = upload(gl.ARRAY_BUFFER, attribute);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, attribute.itemSize, gl.FLOAT, false, 0, 0);
      if (attribute.usage === gl.DYNAMIC_DRAW) dynamic.push({attribute, buffer, version: attribute.version});
    }
    const index = geometry.index;
    if (index) upload(gl.ELEMENT_ARRAY_BUFFER, index);
    gl.bindVertexArray(null);
    const uniforms = Object.entries(material.uniforms).flatMap(([name, uniform]) => {
      const loc = gl.getUniformLocation(program, name);
      if (!loc) return [];
      const v = uniform.value;
      if (typeof v === "number") return [() => gl.uniform1f(loc, uniform.value)];
      if (v.isMatrix4) return [() => gl.uniformMatrix4fv(loc, false, v.elements)];
      if (v.isVector2) return [() => gl.uniform2f(loc, v.x, v.y)];
      if (v.isVector3) return [() => gl.uniform3f(loc, v.x, v.y, v.z)];
      if (v.isVector4) return [() => gl.uniform4f(loc, v.x, v.y, v.z, v.w)];
      if (v === ink) return [() => gl.uniform1i(loc, 0)];
      throw new Error("Unknown emblem uniform " + name);
    });
    return () => {
      gl.useProgram(program);
      gl.bindVertexArray(vao);
      for (const item of dynamic) {
        if (item.attribute.version === item.version) continue;
        gl.bindBuffer(gl.ARRAY_BUFFER, item.buffer);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, item.attribute.array);
        item.version = item.attribute.version;
      }
      if (twoSided) gl.disable(gl.CULL_FACE);
      else gl.enable(gl.CULL_FACE);
      gl.depthMask(material.depthWrite);
      for (const set of uniforms) set();
      if (index) gl.drawElements(gl.TRIANGLES, index.count, index.array instanceof Uint32Array ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, 0);
      else gl.drawArrays(gl.TRIANGLES, 0, geometry.getAttribute("position").count);
    };
  }
  return {
    pass,
    clear() {
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
      gl.depthMask(true);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      if (textureVersion !== ink.version) {
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, ink.image as HTMLCanvasElement);
        textureVersion = ink.version;
      }
    },
    dispose() {
      for (const vao of arrays) gl.deleteVertexArray(vao);
      for (const buffer of buffers) gl.deleteBuffer(buffer);
      for (const program of programs.values()) gl.deleteProgram(program);
      gl.deleteTexture(texture);
    },
  };
}
