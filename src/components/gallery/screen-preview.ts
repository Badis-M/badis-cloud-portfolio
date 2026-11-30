const strokes: Record<string, string> = {
  P: "M3 35V2H21Q26 2 26 7V14Q26 19 20 19H3",
  R: "M3 35V2H20Q26 2 26 7V13Q26 18 20 18H3 M15 18L27 35",
  O: "M8 2H20Q26 2 26 8V29Q26 35 20 35H8Q2 35 2 29V8Q2 2 8 2Z",
  J: "M3 2H25 M22 2V29Q22 35 16 35H9Q3 35 3 29V26",
  E: "M26 2H3V35H26 M3 18H23",
  C: "M26 9V8Q26 2 20 2H8Q2 2 2 8V29Q2 35 8 35H20Q26 35 26 29V28",
  T: "M1 2H27 M14 2V35",
  S: "M26 8V7Q26 2 20 2H8Q2 2 2 8V12Q2 16 8 17L20 20Q26 21 26 26V29Q26 35 20 35H8Q2 35 2 29V27",
  A:"M2 35V15L11 2H18L27 15V35 M2 21H27",
  F:"M3 35V2H26 M3 18H23",
  I:"M2 2H26 M14 2V35 M2 35H26",
  L:"M3 2V35H26",
  M:"M2 35V2H4L14 18L24 2H26V35",
  N:"M3 35V2H5L25 35H26V2",
  X:"M2 2L26 35 M26 2L2 35",
  É:"M26 2H3V35H26 M3 18H23 M13 -3L19 -8",
  D: "M3 35V2H15Q26 2 26 13V24Q26 35 15 35Z",
  U: "M2 2V27Q2 35 10 35H18Q26 35 26 27V2",
  K: "M3 2V35 M26 2L4 20 M12 13L27 35",
};

export function screenWordmark(title: string) {
  const letters = [...title.toUpperCase()];
  const width = letters.length * 35 - 6;
  return {
    width,
    share: Math.min(.78, .395 * width / 204),
    paths: letters.map((letter, index) => ({ x: index * 35, d: strokes[letter]! })),
  };
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number,
  width: number, lineHeight: number, maxLines: number) {
  let line = "";
  let count = 1;
  for (const word of text.trim().split(/\s+/)) {
    const next = line ? line + " " + word : word;
    if (line && ctx.measureText(next).width > width) {
      if (count === maxLines) {
        ctx.fillText(line + "…", x, y, width);
        return y + lineHeight;
      }
      ctx.fillText(line, x, y, width);
      y += lineHeight;
      count++;
      line = word;
    } else line = next;
  }
  ctx.fillText(line, x, y, width);
  return y + lineHeight;
}

// The top half is stationary ink. The lower half is a larger page seen through the pane.
export function drawScreenPreview(ctx: CanvasRenderingContext2D, source: HTMLElement, label: string, compact: boolean) {
  const mark = screenWordmark(label);
  const scale = 1024 * mark.share / mark.width;
  ctx.clearRect(0, 0, 1024, 1280);
  ctx.save();
  ctx.translate((1024 - 1024 * mark.share) / 2, 320 - 18 * scale);
  ctx.scale(scale, scale);
  ctx.strokeStyle = "#f3f8ee";
  ctx.lineWidth = 1.85;
  ctx.lineCap = "square";
  ctx.lineJoin = "round";
  for (const glyph of mark.paths) {
    ctx.save();
    ctx.translate(glyph.x, 0);
    ctx.stroke(new Path2D(glyph.d));
    ctx.restore();
  }
  ctx.restore();

  const roomWidth = 1024 * (compact ? 1.40 : 1.22);
  const roomHeight = 640 * (compact ? 1.48 : 1.38);
  const mono = '"Share Tech Mono", monospace';
  ctx.save();
  ctx.translate(0, 640);
  ctx.scale(1024 / roomWidth, 640 / roomHeight);
  ctx.textBaseline = "top";
  ctx.fillStyle = "#819f9e5c";
  ctx.fillRect(roomWidth * .075, roomHeight * .48, roomWidth * .85, 1.2);
  source.querySelectorAll(".preview-subject").forEach((subject, index) => {
    const right = index % 2 === 1;
    const lower = index >= 2;
    const width = roomWidth * (right ? .29 : .43);
    const x = right ? roomWidth * .925 - width : roomWidth * .075;
    let y = roomHeight * (lower ? .66 : .075);
    const image = subject.querySelector("img");
    if (image) {
      const height = compact ? 95 : 76;
      if (image.complete && image.naturalWidth) {
        ctx.drawImage(image, x, y, height * image.naturalWidth / image.naturalHeight, height);
      }
      y += height + 9;
    }
    const caption = subject.querySelector("small")?.textContent;
    if (caption) {
      ctx.font = `400 ${compact ? 22 : 16}px ${mono}`;
      ctx.fillStyle = "#bdd6d2";
      y = wrapText(ctx, caption.toUpperCase(), x, y, width, compact ? 27 : 20, 1) + 7;
    }
    const headingSize = (compact ? 1.26 : 1) * (index === 0 ? 42 : 31);
    ctx.font = `400 ${headingSize}px ${mono}`;
    ctx.fillStyle = "#e5efea";
    y = wrapText(ctx, subject.querySelector("strong")!.textContent!, x, y, width, headingSize * 1.07, 3) + 7;
    ctx.font = `400 ${compact ? 27 : 20}px system-ui, sans-serif`;
    ctx.fillStyle = "#b7cbce";
    wrapText(ctx, subject.querySelector(".preview-copy")!.textContent!, x, y, width, compact ? 34 : 27, 3);
  });
  ctx.restore();
}
