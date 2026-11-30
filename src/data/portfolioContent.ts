export const portfolioLinks = {
  cv: "/Badis_Cloud_AI.pdf",
  github: "https://github.com/Badis-M",
  linkedin: "https://www.linkedin.com/in/merakchi",
  consulting: "https://consulting.badismerakchi.com/",
  email: "badis.merakchi@gmail.com",
};

const sharedStacks = {
  featured: [
    "AWS",
    "EKS",
    "Terraform",
    "Helm",
    "Docker",
    "FastAPI",
    "GitHub Actions",
    "IAM/OIDC",
    "Prometheus",
    "Grafana",
  ],
  azureMigration: [
    "Azure",
    "AKS",
    "ACR",
    "Terraform",
    "Kubernetes",
    "Kustomize",
    "Docker",
    "FastAPI",
    "PostgreSQL",
    "GitHub Actions",
    "OIDC",
    "Prometheus",
    "Grafana",
  ],
} as const;

const sharedProjectLinks = {
  featured: "https://github.com/Badis-M/aws-eks-platform-golden-path",
  azureMigration: "https://github.com/Badis-M/azure-legacy-app-migration-lab",
} as const;

export const learningPlatforms = {
  academy: {
    title: "Infra Academy",
    url: "https://academy.badismerakchi.com/",
    image: "/images/projects/infra-academy.png",
    topics: ["Cloud", "DevOps", "Platform", "SRE"],
  },
  fr: {
    heroLink: "Découvrir Infra Academy",
    projectsTitle: "Projets en pratique",
    projectsLead: "Une académie pour apprendre, un serveur pour expérimenter et deux dépôts pour suivre un déploiement de bout en bout.",
    beta: "Bêta",
    academyDescription: "J’y rassemble des explications visuelles sur le cloud, DevOps et SRE. Chaque lecteur peut suivre les cours et reproduire les exercices sur sa propre machine.",
    academyAlt: "Accueil d’Infra Academy avec les accès aux cours, labs et incidents.",
    explore: "Explorer la plateforme",
    engineeringTitle: "Projets d’infrastructure",
  },
  en: {
    heroLink: "Explore Infra Academy",
    projectsTitle: "Projects in practice",
    projectsLead: "An academy for learning, a server for experiments and two repositories that trace a deployment from start to finish.",
    beta: "Beta",
    academyDescription: "I bring visual lessons on cloud infrastructure, DevOps and SRE together here. Readers can follow the courses and run the exercises on their own machines.",
    academyAlt: "Infra Academy homepage with links to courses, labs and incidents.",
    explore: "Explore the platform",
    engineeringTitle: "Infrastructure projects",
  },
} as const;

export const portfolioContent = {
  en: {
    lang: "en",
    title: "Badis Merakchi | Cloud & DevOps Engineer in Geneva",
    description:
      "Cloud & DevOps Engineer near Geneva with 8+ years in IT. Portfolio covering AWS, Azure, OCI, Terraform, Kubernetes, CI/CD, and Swiss client delivery.",

    nav: {
      skills: "Skills",
      experience: "Experience",
      projects: "Projects",
      contact: "Contact",
    },

    languageLabel: "Language switcher",

    hero: {
      status: "Geneva - French Switzerland · Cloud / DevOps / Infrastructure",
      title: "Cloud & DevOps Engineer building secure, automated cloud platforms.",
      lead:
        "I have more than eight years in IT. At Oracle in Geneva I worked on AWS, Azure and OCI for Swiss clients, from infrastructure as code to securing live environments.",
      teachingLead:
        "Whether teaching engineering students or leading workshops with technical teams, I like to explain systems by getting them to work.",
      platformsLead:
        "I develop Infra Academy to make those exercises accessible. On my own server I also explore AI agent platforms with OpenClaw and local language models.",
      cvButton: "Download CV",
      availability: "Currently Available",
      metrics: [
        ["Role", "Cloud & DevOps Engineer"],
        ["Focus", "Automation · IaC · Security · FinOps"],
        ["Cloud", "OCI · AWS · Azure"],
        ["Location", "Geneva area"],
      ],
    },

    skillsSection: {
      eyebrow: "Technical scope",
      title: "Professional delivery",
    },

    experienceSection: {
      eyebrow: "Professional experience",
      title: "Oracle — Senior Cloud Consultant",
      oracleLocation: "Geneva, Switzerland",
      oraclePeriod: "2022 – 2026",
      oracleDescription:
        "Cloud consulting and infrastructure delivery across Swiss banking, financial, industrial, and data-oriented environments. Professional work covered OCI, AWS, and Azure, including landing zones, Terraform, Ansible, CI/CD, Kubernetes, EKS, AKS, cloud security, FinOps, and operational readiness.",
      featuredEngagementLabel: "Primary engagement",
      engagementsTitle: "Other selected client engagements",
      crossClientTitle: "Work across engagements",
      proofSummaryLabel: "Oracle experience summary",
      proofItems: ["Selected client engagements", "OCI · AWS · Azure", "Banking · Industry · Data"],
    },

    projectsSection: {
      eyebrow: "Selected engineering projects",
      title: "Cloud, DevOps, and Platform Engineering projects",
      featuredLabel: "Featured project",
      spotlightLabel: "Cloud migration spotlight",
      scopeTitle: "Project scope",
      stackTitle: "Stack",
      featuredRepositoryLabel: "View featured repository →",
      spotlightRepositoryLabel: "View featured repository →",
    },

    contactSection: {
      eyebrow: "Contact",
      title: "Let’s discuss Cloud, DevOps, and infrastructure delivery.",
      intro:
        "I’m looking for a permanent role between Geneva and Lausanne. Tell me about the team, the platform and what you’re working on. My freelance CV is also available for consulting enquiries.",
      emailLabel: "Email",
      locationLabel: "Location",
      locationValue: "Geneva area",
      availabilityLabel: "Availability",
      availabilityValue: "Open to Cloud & DevOps opportunities",
      profilesLabel: "Profiles",
    },

    footer: "© 2026 Badis Merakchi · Built with Astro · Deployed on Cloudflare Workers",

    skills: [
      ["Cloud Platforms", "OCI, AWS, Azure"],
      ["Infrastructure as Code", "Terraform, reusable infrastructure patterns"],
      ["Provisioning & Configuration", "Ansible, Bash, server configuration"],
      ["CI/CD", "GitHub Actions, staged pipelines, controlled approvals"],
      ["Kubernetes Platforms", "Kubernetes, Amazon EKS, Azure AKS"],
      ["Kubernetes Tooling", "kind, Helm, Kustomize, kubectl"],
      ["Security & Governance", "IAM, SSO, OCI Cloud Guard, access control"],
      ["Networking", "VCN/VPC, subnets, DNS, HTTPS, secure connectivity"],
      ["Linux & Operations", "Monitoring, patching, troubleshooting, production readiness"],
      ["Database Migrations", "ExaCC migration support, scripts, database tuning"],
      ["FinOps", "Consumption audits, right-sizing, cost optimization"],
      ["Observability", "Prometheus, Grafana, ServiceMonitor"],
      ["Containers & Applications", "Docker, FastAPI, Node.js, PostgreSQL"],
      ["Platform Patterns", "RBAC, NetworkPolicy, probes, resource limits, GitOps concepts"],
      ["Client Delivery", "Workshops, documentation, handover, go-live support"],
    ],

    clientEngagements: [
      {
        client: "Avaloq",
        title: "Multi-cloud platforms and landing zones",
        outcome: "At Avaloq I helped roll out the same AWS and OCI foundations across three environments. Teams could reuse the modules and review each production change. I also worked on the Kubernetes clusters.",
        highlights: [
          "AWS and OCI landing zones across development, staging, and production environments",
          "Terraform provisioning and reusable infrastructure patterns",
          "Ansible post-provisioning configuration",
          "GitHub Actions pipelines with controlled approvals",
          "Kubernetes cluster administration and work with Amazon EKS",
          "IAM, networking, governance, and OCI Cloud Guard",
        ],
      },
      {
        client: "Rothschild",
        title: "Secure SFTP infrastructure on OCI",
        outcome: "For sensitive data transfers I helped set up a dedicated SFTP service on OCI. SSH keys, scoped network rules and an audit trail controlled access.",
        highlights: [
          "OCI compute, VCN, subnets, and public/private addressing",
          "Secure transfers with SSH keys, IAM, SSO, and audit mechanisms",
          "Network and port configuration for secure SFTP access",
          "Sensitive data transfers in a financial environment",
        ],
      },
      {
        client: "Swissquote",
        title: "Exadata Cloud@Customer migration support",
        outcome: "I worked directly with Swissquote’s engineers on their banking database migration to Exadata Cloud@Customer and helped tune performance.",
        highlights: [
          "Database migration support and tuning",
          "Delivery in a critical banking environment",
          "Direct collaboration with Swissquote technical teams",
        ],
      },
      {
        client: "Corner Bank",
        title: "Exadata Cloud@Customer migration support",
        outcome: "At Corner Bank I worked on the migration scripts for Exadata Cloud@Customer and helped tune the databases in a critical banking environment.",
        highlights: [
          "Database migration support towards Exadata Cloud@Customer",
          "Scripts supporting the migration",
          "Database tuning support",
          "Delivery in a critical banking environment",
        ],
      },
      {
        client: "LEMO",
        title: "OCI Landing Zone",
        outcome: "To prepare LEMO’s migration I helped build an OCI landing zone. Terraform made the network, access controls and governance rules reproducible.",
        highlights: [
          "Automated infrastructure provisioning with Terraform",
          "Networking, IAM, and cloud governance",
          "Reproducible OCI cloud foundation",
          "Landing zone implementation in an OCI migration context",
        ],
      },
      {
        client: "IEC",
        title: "Data and analytics platform",
        outcome: "At IEC I helped connect data transfer and transformation to the warehouse. Teams could query the prepared data in ADW and explore it in Oracle Analytics Cloud.",
        highlights: [
          "ETL/ELT workflows for a data and analytics platform",
          "Oracle Autonomous Data Warehouse (ADW)",
          "Oracle Analytics Cloud (OAC) for analytical use",
          "Data transfer, transformation, and analytical delivery",
        ],
      },
    ],

    crossClientDelivery: [
      "Linux monitoring, troubleshooting, and quarterly security patching",
      "Technical audits, quality assurance, and production readiness",
      "Cloud governance, IAM, access control, and security reporting",
      "FinOps consumption reviews, right-sizing, and cost optimization",
      "Technical workshops, architecture discussions, and stakeholder coordination",
      "Architecture documentation, runbooks, handover, and go-live support",
    ],

    additionalExperiences: [
      {
        role: "Engineering School Instructor",
        company: "Epitech",
        description:
          "Teaching and mentoring engineering students through technical projects, practical workshops, and skill development.",
        tags: ["Teaching", "Mentoring", "Workshops", "Technical guidance"],
      },
      {
        role: "Project Manager",
        company: "Operational coordination",
        description:
          "Project coordination experience involving planning, follow-up, stakeholder communication, and delivery support.",
        tags: ["Project coordination", "Planning", "Stakeholders", "Delivery"],
      },
    ],

    featuredProject: {
      title: "AWS EKS Platform Golden Path",
      description:
        "I built an ephemeral AWS platform to run a FastAPI service on EKS. The same workflow provisions the infrastructure, deploys the service, checks its health and tears the resources down.",
      metrics: [
        ["Platform", "AWS EKS"],
        ["Delivery", "Terraform + Helm"],
        ["Runtime", "FastAPI on Kubernetes"],
        ["Lifecycle", "Deploy · Observe · Destroy"],
      ],
      proof:
        "Terraform and Helm define the platform. CI/CD checks, application metrics and IAM/OIDC permissions make the deployment verifiable and its lifetime and cost explicit.",
      highlights: [
        "Terraform-managed AWS infrastructure with S3 remote backend",
        "Amazon EKS, ECR, IAM/OIDC and namespace-scoped RBAC",
        "FastAPI service packaged with Docker and deployed with Helm",
        "GitHub Actions CI/CD with controlled manual deployments",
        "Prometheus and Grafana observability with ServiceMonitor validation",
        "Cost-aware ephemeral infrastructure lifecycle",
      ],
      stack: sharedStacks.featured,
      link: sharedProjectLinks.featured,
    },

    spotlightProject: {
      title: "Azure Legacy App Migration",
      description:
        "I moved a FastAPI application backed by PostgreSQL from Docker Compose to AKS, using a local Kubernetes cluster as an intermediate step before deploying on Azure.",
        metrics: [
          ["Platform", "Azure AKS + ACR"],
          ["Delivery", "Terraform + GitHub Actions"],
          ["Runtime", "FastAPI + PostgreSQL"],
          ["Observability", "Prometheus + Grafana"],
        ],
      proof:
        "The repository traces the images, permissions and metrics at each step, from local Kustomize overlays to ACR, OIDC and Prometheus on Azure.",
      highlights: [
        "Containerized a legacy-style FastAPI application and introduced PostgreSQL with Docker Compose",
        "Deployed the stack locally on Kubernetes with kind, Kustomize overlays, and PostgreSQL StatefulSet/PVC",
        "Provisioned Azure Resource Group, ACR, AKS, and remote Terraform state with Terraform modules",
        "Pushed application images to ACR and validated AKS deployment with kubelet AcrPull integration",
        "Added GitHub Actions CI, Azure OIDC authentication check, and manual AKS deployment workflow",
        "Deployed kube-prometheus-stack and exposed FastAPI custom metrics through /metrics and ServiceMonitor",
      ],
      stack: sharedStacks.azureMigration,
      link: sharedProjectLinks.azureMigration,
    },

  },

  fr: {
    lang: "fr",
    title: "Badis Merakchi | Ingénieur Cloud & DevOps à Genève",
    description:
      "Ingénieur Cloud & DevOps près de Genève avec plus de 8 ans dans l'IT. Portfolio : AWS, Azure, OCI, Terraform, Kubernetes, CI/CD et clients suisses.",

    nav: {
      skills: "Compétences",
      experience: "Expérience",
      projects: "Projets",
      contact: "Contact",
    },

    languageLabel: "Sélecteur de langue",

    hero: {
      status: "Disponible en Suisse romande · Cloud / DevOps / Infrastructure",
      title: "Cloud & DevOps Engineer spécialisé dans les plateformes cloud sécurisées et automatisées.",
      lead:
        "J’ai plus de huit ans d’expérience dans l’IT. Chez Oracle à Genève, j’ai travaillé sur AWS, Azure et OCI pour des clients suisses, de l’infrastructure as code à la sécurité des environnements en production.",
      teachingLead:
        "En école d’ingénieurs comme en atelier avec des équipes techniques, j’aime expliquer un système en le faisant fonctionner.",
      platformsLead:
        "Je développe Infra Academy pour rendre ces exercices accessibles. Sur mon propre serveur, j’explore aussi les plateformes d’agents IA avec OpenClaw et les modèles de langage locaux.",
      cvButton: "Télécharger le CV",
      availability: "Disponible actuellement",
      metrics: [
        ["Rôle", "Cloud & DevOps Engineer"],
        ["Focus", "Automation · IaC · Security · FinOps"],
        ["Cloud", "OCI · AWS · Azure"],
        ["Localisation", "Région de Genève"],
      ],
    },

    skillsSection: {
      eyebrow: "Périmètre technique",
      title: "Expérience professionnelle",
    },

    experienceSection: {
      eyebrow: "Expérience professionnelle",
      title: "Oracle — Senior Cloud Consultant",
      oracleLocation: "Genève, Suisse",
      oraclePeriod: "2022 – 2026",
      oracleDescription:
        "Cloud consulting et delivery d'infrastructures dans des environnements suisses bancaires, financiers, industriels et orientés data. L'expérience professionnelle couvre OCI, AWS et Azure, notamment les landing zones, Terraform, Ansible, la CI/CD, Kubernetes, EKS, AKS, la sécurité cloud, le FinOps et la préparation opérationnelle.",
      featuredEngagementLabel: "Mission principale",
      engagementsTitle: "Autres missions clients sélectionnées",
      crossClientTitle: "Interventions communes aux missions",
      proofSummaryLabel: "Synthèse de l'expérience Oracle",
      proofItems: ["Sélection de missions clients", "OCI · AWS · Azure", "Banque · Industrie · Data"],
    },

    projectsSection: {
      eyebrow: "Projets d'ingénierie sélectionnés",
      title: "Projets Cloud, DevOps et Platform Engineering",
      featuredLabel: "Projet principal",
      spotlightLabel: "Projet migration cloud",
      scopeTitle: "Périmètre du projet",
      stackTitle: "Stack",
      featuredRepositoryLabel: "Voir le repository →",
      spotlightRepositoryLabel: "Voir le repository →",
    },

    contactSection: {
      eyebrow: "Contact",
      title: "Discutons Cloud, DevOps et delivery d'infrastructure.",
      intro:
        "Je cherche un CDI entre Genève et Lausanne. Pour un poste, écrivez-moi en précisant l’équipe, la plateforme et les sujets sur lesquels vous souhaitez avancer. Pour une mission, vous trouverez aussi mon CV freelance.",
      emailLabel: "Email",
      locationLabel: "Localisation",
      locationValue: "Région de Genève",
      availabilityLabel: "Disponibilité",
      availabilityValue: "Ouvert aux opportunités Cloud & DevOps",
      profilesLabel: "Profils",
    },

    footer: "© 2026 Badis Merakchi · Built with Astro · Déployé sur Cloudflare Workers",

    skills: [
      ["Cloud Platforms", "OCI, AWS, Azure"],
      ["Infrastructure as Code", "Terraform, patterns d'infrastructure réutilisables"],
      ["Provisioning & Configuration", "Ansible, Bash, configuration serveur"],
      ["CI/CD", "GitHub Actions, pipelines par environnement, approbations contrôlées"],
      ["Kubernetes Platforms", "Kubernetes, Amazon EKS, Azure AKS"],
      ["Kubernetes Tooling", "kind, Helm, Kustomize, kubectl"],
      ["Security & Governance", "IAM, SSO, OCI Cloud Guard, contrôle d'accès"],
      ["Networking", "VCN/VPC, subnets, DNS, HTTPS, connectivité sécurisée"],
      ["Linux & Operations", "Monitoring, patching, troubleshooting, préparation à la production"],
      ["Database Migrations", "Support migration ExaCC, scripts, database tuning"],
      ["FinOps", "Audits de consommation, right-sizing, optimisation des coûts"],
      ["Observability", "Prometheus, Grafana, ServiceMonitor"],
      ["Containers & Applications", "Docker, FastAPI, Node.js, PostgreSQL"],
      ["Platform Patterns", "RBAC, NetworkPolicy, probes, resource limits, concepts GitOps"],
      ["Client Delivery", "Workshops, documentation, handover, accompagnement go-live"],
    ],

    clientEngagements: [
      {
        client: "Avaloq",
        title: "Fondations AWS et OCI pour trois environnements",
        outcome: "Chez Avaloq, j’ai contribué à déployer les mêmes fondations AWS et OCI dans trois environnements. Les équipes pouvaient réutiliser les modules et faire approuver chaque passage en production. J’intervenais aussi sur les clusters Kubernetes.",
        highlights: [
          "Landing zones AWS et OCI pour le développement, la préproduction et la production",
          "Modules Terraform réutilisables pour provisionner les ressources",
          "Configuration des serveurs avec Ansible après leur création",
          "Pipelines GitHub Actions avec approbations contrôlées",
          "Administration de clusters Kubernetes et interventions sur Amazon EKS",
          "Gestion des accès IAM, du réseau et de la gouvernance avec OCI Cloud Guard",
        ],
      },
      {
        client: "Rothschild",
        title: "Infrastructure SFTP sécurisée sur OCI",
        outcome: "Pour les échanges de données sensibles, j’ai participé à la mise en place d’un service SFTP sur OCI. Les accès reposaient sur des clés SSH, des règles réseau ciblées et des traces d’audit.",
        highlights: [
          "Instances OCI Compute, réseaux VCN, sous-réseaux et adresses publiques et privées",
          "Transferts sécurisés avec clés SSH, IAM, SSO et mécanismes d'audit",
          "Configuration du réseau et des ports pour les accès SFTP sécurisés",
          "Transfert de données sensibles dans un environnement financier",
        ],
      },
      {
        client: "Swissquote",
        title: "Migration de bases vers Exadata Cloud@Customer",
        outcome: "Avec l’équipe technique de Swissquote, j’ai accompagné la migration des bases bancaires sur Exadata Cloud@Customer et travaillé sur le réglage de leurs performances.",
        highlights: [
          "Accompagnement de la migration et optimisation des performances des bases",
          "Intervention dans un environnement bancaire critique",
          "Collaboration directe avec les équipes techniques de Swissquote",
        ],
      },
      {
        client: "Corner Bank",
        title: "Migration de bases vers Exadata Cloud@Customer",
        outcome: "Pour Corner Bank, j’ai travaillé sur les scripts de migration vers Exadata Cloud@Customer et sur le réglage des bases dans un environnement bancaire critique.",
        highlights: [
          "Accompagnement de la migration des bases vers Exadata Cloud@Customer",
          "Scripts utilisés lors de la migration",
          "Appui au réglage des performances des bases",
          "Intervention dans un environnement bancaire critique",
        ],
      },
      {
        client: "LEMO",
        title: "OCI Landing Zone",
        outcome: "Pour préparer la migration de LEMO, j’ai contribué à construire une landing zone OCI. Terraform permettait de reproduire la configuration réseau, les accès et les règles de gouvernance.",
        highlights: [
          "Création automatisée des ressources avec Terraform",
          "Configuration du réseau, des accès IAM et des règles de gouvernance",
          "Fondation cloud OCI reproductible",
          "Mise en place de la landing zone dans un contexte de migration OCI",
        ],
      },
      {
        client: "IEC",
        title: "Des flux de données à l’analyse",
        outcome: "Chez IEC, j’ai contribué à la chaîne qui transfère et transforme les données. Les équipes pouvaient ensuite interroger l’entrepôt ADW et explorer les résultats dans Oracle Analytics Cloud.",
        highlights: [
          "Flux ETL/ELT pour préparer les données destinées à l’analyse",
          "Oracle Autonomous Data Warehouse (ADW)",
          "Oracle Analytics Cloud (OAC) pour l'exploitation analytique",
          "Transfert, transformation et exploitation analytique des données",
        ],
      },
    ],

    crossClientDelivery: [
      "Supervision des systèmes Linux, diagnostic des incidents et correctifs de sécurité trimestriels",
      "Audits techniques, contrôles qualité et préparation à la production",
      "Gouvernance cloud, contrôle des accès IAM et rapports de sécurité",
      "Revues FinOps de la consommation et ajustement des ressources pour maîtriser les coûts",
      "Ateliers techniques, décisions d’architecture et coordination des équipes",
      "Documentation d’architecture, procédures d’exploitation, passation et accompagnement des mises en production",
    ],

    additionalExperiences: [
      {
        role: "Engineering School Instructor",
        company: "Epitech",
        description:
          "Enseignement et accompagnement d'étudiants ingénieurs à travers des projets techniques, des workshops pratiques et du développement de compétences.",
        tags: ["Teaching", "Mentoring", "Workshops", "Technical guidance"],
      },
      {
        role: "Project Manager",
        company: "Coordination opérationnelle",
        description:
          "Expérience en coordination projet couvrant la planification, le suivi, la communication avec les parties prenantes et le support à la delivery.",
        tags: ["Project coordination", "Planning", "Stakeholders", "Delivery"],
      },
    ],

    featuredProject: {
      title: "AWS EKS Platform Golden Path",
      description:
        "J’ai construit une plateforme AWS éphémère pour déployer un service FastAPI sur EKS. Le même parcours couvre la création de l’infrastructure, le déploiement, l’observation et la destruction des ressources.",
      metrics: [
        ["Platform", "AWS EKS"],
        ["Delivery", "Terraform + Helm"],
        ["Runtime", "FastAPI on Kubernetes"],
        ["Lifecycle", "Deploy · Observe · Destroy"],
      ],
      proof:
        "Terraform et Helm décrivent la plateforme. Les validations CI/CD, les métriques et les droits IAM/OIDC permettent de vérifier le déploiement et de maîtriser son cycle de vie et ses coûts.",
      highlights: [
        "Infrastructure AWS gérée par Terraform, avec état distant dans S3",
        "Amazon EKS, ECR, accès IAM/OIDC et permissions RBAC limitées au namespace",
        "Service FastAPI conteneurisé avec Docker et déployé avec Helm",
        "Pipeline GitHub Actions avec déclenchement manuel des déploiements",
        "Supervision avec Prometheus et Grafana, et vérification de la collecte via ServiceMonitor",
        "Destruction des ressources éphémères après validation pour limiter les coûts",
      ],
      stack: sharedStacks.featured,
      link: sharedProjectLinks.featured,
    },

    spotlightProject: {
      title: "Azure Legacy App Migration",
      description:
        "J’ai fait évoluer une application FastAPI avec PostgreSQL depuis Docker Compose jusqu’à AKS. Le cluster local sert d’étape intermédiaire avant le déploiement sur Azure.",
      metrics: [
          ["Platform", "Azure AKS + ACR"],
          ["Delivery", "Terraform + GitHub Actions"],
          ["Runtime", "FastAPI + PostgreSQL"],
          ["Observability", "Prometheus + Grafana"],
        ],
      proof:
        "Le dépôt montre comment les images, les accès et les métriques évoluent à chaque étape, de Kustomize en local à ACR, OIDC et Prometheus sur Azure.",
      highlights: [
          "Conteneurisation de FastAPI et intégration de PostgreSQL en local avec Docker Compose",
          "Déploiement sur kind avec des overlays Kustomize, un StatefulSet PostgreSQL et un volume persistant",
          "Création du groupe de ressources Azure, d’ACR, d’AKS et de l’état distant avec des modules Terraform",
          "Publication des images dans ACR et vérification de l’accès AcrPull du kubelet sur AKS",
          "Intégration continue avec GitHub Actions, contrôle de l’authentification Azure OIDC et déploiement manuel sur AKS",
          "Déploiement de kube-prometheus-stack et collecte des métriques FastAPI via /metrics et ServiceMonitor",
      ],
      stack: sharedStacks.azureMigration,
      link: sharedProjectLinks.azureMigration,
    },

  },
} as const;
