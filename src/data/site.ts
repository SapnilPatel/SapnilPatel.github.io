// ── Single source of truth for all site content ──────────────────────────
// Edit this file to update the site. No component changes needed.

export const profile = {
  name: 'Sapnil Patel',
  handle: 'sapnilpatel',
  title: 'Software & AI Engineer',
  tagline: 'I build intelligent systems and the infrastructure they run on — high-performance backends, distributed systems, agentic AI workflows, and LLM applications that ship.',
  location: 'Los Angeles, CA',
  email: 'sapnilku@usc.edu',
  github: 'https://github.com/SapnilPatel',
  linkedin: 'https://www.linkedin.com/in/sapnilpatel/',
  medium: 'https://medium.com/@SapnilPatel',
  resumeUrl: '/resume.pdf',
  // recruiter-facing availability status — shown as the green-pulse pill
  status: 'Open to full-time AI / SDE roles · graduating Dec 2026',
};

// ── featured projects — screenshot cards, shown first under Work ─────────
// The first entry renders as the wide lead card. Every number comes from the
// project's own repo (README / results files); keep it that way.
export const featured = [
  {
    tag: 'Full-stack · SaaS product',
    name: 'SignGate',
    summary:
      'A live e-signature web app. A company uploads its client agreement once, SignGate finds where to sign, and each client signs on a phone with no account. Everyone gets a sealed PDF with an audit certificate.',
    metrics: [
      { value: '800+', label: 'automated tests' },
      { value: '4', label: 'agreement formats: PDF, Word, image, text' },
      { value: 'SHA-256', label: 'sealed, publicly verifiable PDFs' },
    ],
    stack: ['TypeScript', 'Next.js', 'PostgreSQL', 'REST API', 'Signed webhooks', 'Playwright'],
    repo: 'https://github.com/SapnilPatel/signgate',
    demo: { label: 'Try it live', url: 'https://signgate-theta.vercel.app' },
    image: { src: '/work/signgate.webp', alt: 'SignGate files list showing which client agreements are waiting, signed or need attention', width: 1280, height: 800 },
    phone: { src: '/work/signgate-phone.webp', alt: 'SignGate signing page on a phone', width: 480, height: 1039 },
    footnote: 'Screens show a fictional demo company.',
  },
  {
    tag: 'AI agents · RAG',
    name: 'Silicon Validation Log-Analysis Agent',
    summary:
      'Reads chip-test logs and tells engineers why a test failed. A LangGraph team of agents triages each failure, retrieves similar past incidents, and names a root cause with the log lines that prove it.',
    metrics: [
      { value: '94%', label: 'root causes named correctly on 52 held-out failures' },
      { value: '1.45M', label: 'log events parsed in 23 seconds' },
      { value: '61', label: 'tests, run on 3 Python versions in CI' },
    ],
    stack: ['LangGraph', 'Claude', 'Chroma', 'HDBSCAN', 'FastAPI', 'Docker'],
    repo: 'https://github.com/SapnilPatel/Silicon-Validation-Log-Analysis-Agent',
    demo: { label: 'Explore the project', url: 'https://sapnilpatel.github.io/Silicon-Validation-Log-Analysis-Agent/' },
    image: { src: '/work/svla.webp', alt: 'Project page for the log-analysis agent with its measured accuracy and speed', width: 1120, height: 700 },
    footnote: 'Synthetic logs. A rule-based version scores 96%; Claude is better calibrated when it is wrong.',
  },
  {
    tag: 'Data science · Fraud detection',
    name: 'Fraud-Ring Investigator',
    summary:
      'Finds money-laundering rings in bank transfers without any labeled data, then has an AI agent write the case report. Any report citing a transfer outside the ring is rejected and sent back.',
    metrics: [
      { value: '82.2%', label: 'precision, vs 55.0% for supervised XGBoost' },
      { value: '5.08M', label: 'transfers processed with PySpark' },
      { value: '50/50', label: 'reports citing only real transfers' },
    ],
    stack: ['PySpark', 'HDBSCAN', 'XGBoost', 'Claude', 'Streamlit'],
    repo: 'https://github.com/SapnilPatel/fraud-ring-investigator',
    image: { src: '/work/fraud-ring.webp', alt: 'Fraud-Ring Investigator showing a graph of transfers between accounts next to the agent-written case report', width: 1120, height: 700 },
    footnote: 'IBM synthetic data. Precision compared at the same number of flagged accounts; recall is 38.0%.',
  },
  {
    tag: 'Computer vision · Robotics',
    name: 'Walkdown Insights',
    summary:
      'Turns a robot\'s inspection round into a to-do list for the plant team. It reads each gauge from the camera, flags alarms and slow drift, and hands any reading it does not trust to a person.',
    metrics: [
      { value: '50 ms', label: 'to read one gauge' },
      { value: '12', label: 'stops inspected in the demo round' },
      { value: '0', label: 'training images needed' },
    ],
    stack: ['Python', 'OpenCV', 'FastAPI'],
    repo: 'https://github.com/SapnilPatel/roger-walkdown-insights',
    demo: { label: 'Open the dashboard', url: 'https://sapnilpatel.github.io/roger-walkdown-insights/' },
    image: { src: '/work/walkdown.webp', alt: 'Walkdown Insights dashboard listing three gauges that need attention, each with its camera frame', width: 1120, height: 700 },
    footnote: 'Independent concept demo on simulated data.',
  },
  {
    tag: 'Offline systems · Hackathon',
    name: 'RescueNet',
    summary:
      'An SOS that works when cell towers are down. Any phone joins a nearby beacon over Wi-Fi and sends for help from its browser; the beacon stores the message and delivers it once it reaches the internet.',
    metrics: [
      { value: '48 hrs', label: 'to build, at USC Viterbi' },
      { value: '9', label: 'end-to-end tests' },
      { value: '2', label: 'languages: English and Spanish' },
    ],
    stack: ['Python', 'Flask', 'FastAPI', 'SQLite', 'Android'],
    repo: 'https://github.com/SapnilPatel/RescueNet',
    image: { src: '/work/rescuenet.webp', alt: 'RescueNet headquarters dashboard with a live map and SOS messages ranked by urgency', width: 1120, height: 700 },
    footnote: 'Hackathon project, LA Tech Week 2026.',
  },
];

// ── flagship case studies — one AI, one SDE, shown before everything else ──
export const flagships = [
  {
    tag: 'AI · ML Systems',
    name: 'llm-inference-optimizer',
    repo: 'https://github.com/SapnilPatel/llm-inference-optimizer',
    oneLiner: 'A distributed LLM serving platform that makes LLaMA-3 & Mistral answer faster, cheaper, and at higher volume.',
    problem: 'Naive LLM serving runs one request at a time in FP32 — GPUs sit idle between requests and memory is wasted, making inference slow and expensive.',
    approach: [
      'Dynamic batching: concurrent requests merged into a single forward pass within a max_wait_ms window',
      'Explicit KV-cache decode loop with a memory estimator for OOM-safe admission control',
      'FP16/BF16 mixed precision with automatic CPU→FP32 fallback',
      'Tensor parallelism across GPUs via DeepSpeed, with async batching scheduler and admission control for backpressure',
      'Prometheus + Grafana observability; deployed on GCP via GKE with horizontal pod autoscaling for zero-downtime serving',
    ],
    metrics: [
      { value: '2.3×', label: 'throughput vs FP32 baseline' },
      { value: '−38%', label: 'GPU memory' },
      { value: 'p50–p99', label: 'tail latency, tracked & tuned' },
    ],
    architecture: `HTTP ─▶ FastAPI ─▶ InferenceEngine ─▶ DynamicBatcher ─▶ ModelBackend
                     │                   │                  │
                /metrics           async queue +      prefill + KV-cached
               (Prometheus)       max_wait window     decode, FP16/BF16 · TP`,
    stack: ['PyTorch', 'DeepSpeed', 'FastAPI', 'GKE / GCP', 'Prometheus', 'Grafana'],
    note: 'Inference cost is an engineering problem, not a hardware bill you just pay.',
  },
  {
    tag: 'SDE · Systems',
    name: 'minisearch',
    repo: 'https://github.com/SapnilPatel/minisearch',
    oneLiner: 'A search engine built from first principles — crawler, index, and ranker — answering queries in milliseconds, with the performance numbers to prove it.',
    problem: 'Search frameworks hide the interesting parts. Building the whole pipeline from scratch — crawling, deduplication, indexing, BM25 ranking — exposes every data-structure and memory trade-off that makes real search engines fast.',
    approach: [
      'Positional inverted index with sorted posting-list intersection, phrase matching, and bounded min-heap top-K selection',
      'Parallel async crawl pipeline: bounded worker pools, backpressure, a priority frontier enforcing per-host politeness, graceful shutdown',
      'From-scratch bloom filter for URL dedup — measured 1.02% false-positive rate, within 2% of theory',
      '215 tests passing in CI',
    ],
    metrics: [
      { value: '1–13ms', label: 'p50 query latency (BM25, 20K docs)' },
      { value: '7,400', label: 'pages/sec crawl @ 40 MB peak memory' },
      { value: '99×', label: 'less URL-dedup memory vs a hash set' },
    ],
    architecture: `seeds ─▶ frontier (per-host politeness) ─▶ async fetchers (bounded pool)
             ▲                                  │
       bloom-filter dedup ◀── links ─── parser ─▶ positional inverted index
                                                      │
query ─▶ tokenize ─▶ posting-list intersection ─▶ BM25 ─▶ top-K heap`,
    stack: ['Python', 'asyncio', 'BM25', 'REST API', 'Prometheus'],
    note: 'Inverting the question — look up the word, not the page — is the one trick that makes every search engine fast.',
  },
];

export const roles = [
  {
    title: 'AI Automation Intern',
    org: 'Pacific Production Services, Inc. · USA',
    period: 'Jun 2026 — Nov 2026',
    points: [
      'Deployed a production Claude agent the company uses for executive outreach, connected through MCP to 2 live systems (Apollo, Microsoft 365) to research prospects and draft and send from the VP\'s mailbox',
      'Automated 100% of rental-agreement generation from live scheduling data via an idempotent, unit-tested pipeline with content-hash change detection — saving 4 hours of manual work a day and $22,000 a year',
    ],
  },
  {
    title: 'AI Research Assistant',
    org: 'USC-CeNEC Lab · USA',
    period: 'Mar 2025 — present',
    points: [
      'Engineered distributed evaluation engines benchmarking LLM outputs across 1,050+ experiments, improving throughput by 50%',
      'Built custom Ollama inference pipelines integrating fine-tuned local models into automated agent frameworks',
    ],
  },
  {
    title: 'Software Developer Intern',
    org: 'Nivaan Infotech · India',
    period: 'Jan 2024 — Oct 2024',
    points: [
      'Developed conversational backends over a PostgreSQL order-processing service, eliminating 1–2 hours of manual request handling daily',
      'Deployed predictive modeling and PPO-based reinforcement learning for personalization — lifting engagement 25% under differential privacy (TensorFlow Privacy)',
    ],
  },
  {
    title: 'AI Engineer Intern',
    org: 'CHARUSAT · India',
    period: 'Jan 2023 — Aug 2023',
    points: [
      'Synthesized 5,000+ biomedical records and 50+ scholarly studies to extract predictive clinical features, revealing diagnostic patterns and high-impact risk factors for early breast cancer',
      'Validated an ML model with scalable data pipelines — work recognized with a peer-reviewed publication',
    ],
    link: {
      label: 'Published in AIP Conference Proceedings ↗',
      url: 'https://pubs.aip.org/aip/acp/article-abstract/2965/1/020005/3302223/',
    },
  },
  {
    title: 'Python Developer Intern',
    org: 'HexaCoder Technologies · India',
    period: 'May 2022 — Jun 2022',
    points: [
      'Built a real-time drowsiness detector (YOLOv5) with 95% accuracy, reducing false positives by 20%',
      'Built a GAN for handwritten-digit generation reaching 98% similarity to MNIST while cutting training time 30%; ran knowledge-sharing sessions with peers',
    ],
  },
];

export const volunteering = [
  {
    role: 'Core Tech Team Member',
    org: 'DeCodeCafe Community',
    period: 'Jul 2023 — May 2024',
    body: 'Organized and managed events promoting open-source contribution, helping students take on real-world projects.',
  },
  {
    role: 'Contributor',
    org: 'GirlScript Summer of Code',
    period: 'May 2023 — Aug 2023',
    body: 'Open-source NLP: text-classification and preprocessing pipelines, fine-tuned language models on real-world datasets, improved documentation with mentors.',
  },
  {
    role: 'Contributor',
    org: 'Social Summer of Code',
    period: 'Jun 2023 — Aug 2023',
    body: 'Implemented and fine-tuned deep-learning models for an object-detection project; improved data preprocessing pipelines and model accuracy.',
  },
  {
    role: 'Student Coordinator',
    org: 'Code Unnati (SAP)',
    period: 'Aug 2022 — Aug 2023',
    body: 'Coordinated a cohort of 80 students; facilitated learning across ML, AI, and edge computing; mentored peers and bridged students with program mentors.',
  },
];

export const education = [
  {
    school: 'University of Southern California',
    degree: 'MS, Applied Data Science',
    period: 'Jan 2025 — Dec 2026',
    detail: 'Data Management · ML for Data Science · Predictive Analytics · Data Mining',
  },
  {
    school: 'CHARUSAT University',
    degree: 'B.Tech, Computer Engineering',
    period: 'Oct 2020 — May 2024',
    detail: 'Artificial Intelligence · Natural Language Processing · Data Structures & Algorithms · Operating Systems · Computer Networking · Computer Vision · Database Management Systems',
    extra: '3.7 GPA · Student Coordinator, Machine Learning Club · SAP Code Unnati · Codepie 2.0 team',
  },
];

// Ordered as shown on the site — one flat list, ChatDB (oldest) last.
export const projects = [
  {
    name: 'CiteAudit',
    repo: 'https://github.com/SapnilPatel/CiteAudit',
    blurb:
      'Checks whether a medical paper really says what another paper cites it for, and shows the sentences behind the answer. Co-developed at USC: 68.0% accuracy on 606 held-out citations, versus 58.4% for the published system.',
    stack: ['PyTorch', 'PubMedBERT', 'DeBERTa', 'Hugging Face'],
  },
  {
    name: 'epoll-httpd',
    repo: 'https://github.com/SapnilPatel/epoll-httpd',
    blurb:
      'A multithreaded HTTP/1.1 server from scratch in C++17 on raw epoll, SO_REUSEPORT, and sendfile — ~150k req/s on a 2-core Xeon, 1.6× nginx throughput at under half the resident memory, with published benchmark methodology.',
    stack: ['C++17', 'epoll', 'sendfile', 'Systems'],
  },
  {
    name: 'Agentic Anomaly & Root-Cause Intelligence',
    repo: 'https://github.com/SapnilPatel/Agentic_Anomaly_and_Root_Cause_Intelligence_Platform',
    blurb:
      'Agent-driven platform that detects anomalies in operational data and reasons about their root cause autonomously.',
    stack: ['Multi-agent', 'Anomaly Detection', 'Python'],
  },
  {
    name: 'Brain-Thought-Visualization',
    repo: 'https://github.com/SapnilPatel/Brain-Thought-Visualization',
    blurb:
      'Reconstructing visual experience from brain activity — where neuroscience meets generative models. Part of my research at USC CeNEC.',
    stack: ['Computer Vision', 'Generative Models', 'fMRI'],
  },
  {
    name: 'Multi-Robot Warehouse Navigation Simulator',
    repo: 'https://github.com/SapnilPatel/Multi-Robot-Warehouse-Navigation-Simulator',
    blurb:
      'Warehouse robots plan routes around shelves and avoid each other. Completed 97.45% of tasks across 196 runs, planning each route in 0.30 ms with A*.',
    stack: ['A*', 'Simulation', 'Python'],
  },
  {
    name: 'ChatDB',
    repo: 'https://github.com/SapnilPatel/ChatDB',
    blurb:
      'Natural-language interface to SQL & NoSQL databases powered by LLMs. Ask questions in plain English; get validated queries and results. Lead developer.',
    stack: ['LLMs', 'SQL', 'NoSQL', 'Semantic Parsing'],
  },
];

export const skills = {
  Languages: ['Python', 'C++', 'Java', 'JavaScript', 'C', 'SQL', 'Bash', 'Kotlin', 'Scala'],
  'ML & Deep Learning': ['PyTorch', 'TensorFlow', 'Transformers', 'Hugging Face', 'DeepSpeed', 'scikit-learn', 'XGBoost', 'OpenCV'],
  'LLM & Agents': ['LangChain', 'LangGraph', 'CrewAI', 'Ollama', 'RAG', 'Vector databases', 'LLM fine-tuning', 'Claude Code'],
  'Backend & Systems': ['FastAPI', 'Docker', 'Kubernetes (GKE)', 'CI/CD', 'Linux', 'Prometheus / Grafana', 'pytest', 'CUDA'],
  'Cloud & Databases': ['AWS (SageMaker, EC2, S3)', 'GCP', 'PostgreSQL', 'MongoDB', 'Redis', 'Pinecone'],
};

export const hobbies = [
  {
    icon: '⛰',
    title: 'On the trail',
    body: 'Travel and hiking are how I reset — new cities, new trails, and the occasional summit. Living in LA means the mountains and the coast are both an hour away, and I take full advantage.',
  },
  {
    icon: '📷',
    title: 'Behind the lens',
    body: 'Photography, mostly of the places the hiking takes me. Framing a shot scratches the same itch as designing a system: composition, constraints, and knowing what to leave out.',
  },
];

export const whatIDo = [
  {
    icon: '◆',
    title: 'Backend & Distributed Systems',
    body: 'Concurrent, high-throughput microservices — FastAPI, PostgreSQL, Redis, async pipelines with backpressure and admission control.',
  },
  {
    icon: '▲',
    title: 'Low-Level & Performance Engineering',
    body: 'Systems from scratch: an epoll HTTP server in C++17 that beats nginx, a search engine with measured millisecond latency. Benchmarked honestly.',
  },
  {
    icon: '●',
    title: 'Agentic AI Systems',
    body: 'Multi-agent workflows, reasoning loops, autonomous task execution — LangGraph, CrewAI, human-in-the-loop pipelines.',
  },
  {
    icon: '■',
    title: 'LLM Applications & Fine-Tuning',
    body: 'RAG, natural language → SQL, LoRA/QLoRA domain adaptation, inference optimization, rigorous evaluation.',
  },
  {
    icon: '△',
    title: 'Data & ML Engineering',
    body: 'End-to-end pipelines from ingestion to serving — PyTorch, TensorFlow, XGBoost, distributed evaluation at scale.',
  },
];
