window.CV_DATA = {
  defaultLang: 'en',
  langs: {
    en: {
      meta: {
        title: 'CV — Trần Anh Tuấn · Full-stack Developer · Python & AI/LLM',
        description:
          'Bilingual CV of Trần Anh Tuấn, a full-stack developer working with Python and AI/LLM applications.',
      },
      fileName: 'tran-anh-tuan-cv-en.pdf',
      ui: {
        languageLabel: 'Language',
        languageOptions: {
          en: 'English',
          vi: 'Tiếng Việt',
        },
        download: '⬇ Download PDF',
        downloading: 'Generating PDF...',
        nav: {
          home: 'Home',
          posts: 'Posts',
          about: 'About',
          contact: 'Contact',
          cv: 'CV',
        },
        footer: {
          text: '© 2026 <strong>tuanta</strong> · Built with love and vanilla HTML',
          home: 'Home',
          posts: 'Posts',
        },
        sections: {
          contact: 'Contact',
          skills: 'Core Skills',
          education: 'Education',
          additional: 'Additional',
          summaryEyebrow: 'Profile',
          summaryTitle: 'Professional Summary',
          experienceEyebrow: 'Career',
          experienceTitle: 'Experience',
          writingEyebrow: 'Knowledge Sharing',
          writingTitle: 'Writing & Courses',
          projectsEyebrow: 'Work Samples',
          projectsTitle: 'Selected Projects',
        },
        miniGroups: {
          languages: 'English',
          workflow: 'Workflow',
          interests: 'Interests',
        },
        projectLink: 'View project',
        writingLink: 'View course',
        print: {
          technologies: 'Technologies',
        },
      },
      profile: {
        name: 'Trần Anh Tuấn',
        initials: 'TA',
        title: 'Full-stack Developer · Python & AI/LLM',
        location: 'Da Nang, Vietnam',
      },
      contact: [
        {
          icon: '✉',
          label: 'Email',
          value: 'ktap23k@gmail.com',
          href: 'mailto:ktap23k@gmail.com',
        },
        {
          icon: '☎',
          label: 'Phone',
          value: '+84 763 025 389',
          href: 'tel:+84763025389',
        },
        {
          icon: '📍',
          label: 'Location',
          value: 'Da Nang, Vietnam',
        },
        {
          icon: '🐙',
          label: 'GitHub',
          value: 'github.com/ktap23k',
          href: 'https://github.com/ktap23k',
        },
        {
          icon: '🌐',
          label: 'Portfolio',
          value: 'ktap23k.github.io',
          href: 'https://ktap23k.github.io',
        },
      ],
      summary: {
        paragraphs: [
          'Full-stack developer with 7+ years of experience (since 2019), specializing in Python and AI/LLM applications. Builds products end to end: Python APIs, microservices, data pipelines, and React/Next.js frontends, through to deployment on AWS and Kubernetes. Has led teams of 3–7, including projects for clients in Japan and India. Currently focused on LLM applications: RAG systems, vector search, and prompt engineering.',
        ],
        highlights: [
          'Python & AI/LLM integration',
          'REST APIs & microservices',
          'RAG, vector search & prompt engineering',
          'Cloud, CI/CD & production support',
        ],
      },
      skillGroups: [
        {
          title: 'Languages',
          items: ['Python', 'JavaScript / TypeScript', 'Go', 'SQL', 'Shell', 'Java', 'C/C++'],
          highlightedItems: ['Python', 'JavaScript / TypeScript'],
        },
        {
          title: 'Frameworks',
          items: ['FastAPI', 'Django', 'Flask', 'Node.js', 'React', 'Next.js', 'Nuxt', 'Flutter'],
        },
        {
          title: 'Data & Storage',
          items: ['PostgreSQL', 'MySQL', 'MongoDB', 'Redis', 'SQL Server', 'Apache Pulsar', 'pgvector', 'FAISS', 'Qdrant'],
        },
        {
          title: 'Cloud & DevOps',
          items: ['Docker', 'Kubernetes', 'AWS', 'Azure', 'GitHub Actions', 'Nginx', 'Linux'],
        },
        {
          title: 'AI / ML / LLM',
          items: ['LLM APIs', 'RAG', 'Prompt Engineering', 'LangChain', 'Fine-tuning', 'TensorFlow', 'YOLO', 'OpenCV', 'MediaPipe', 'OCR'],
        },
        {
          title: 'Web Scraping',
          items: ['Selenium', 'BeautifulSoup', 'Playwright', 'Scrapy', 'Pandas', 'Large-scale data collection'],
        },
      ],
      education: [
        {
          degree: 'B.E. in Information Technology',
          period: '2018 — 2023',
          school: 'Academy of Cryptography Techniques (KMA)',
          details: [
            'Graduation project: hand-gesture vehicle control.',
          ],
        },
      ],
      additional: {
        languages: ['Reads technical docs', 'Basic conversation'],
        workflow: ['Git', 'GitLab', 'Jira', 'Agile Scrum', 'Code review', 'Task estimation'],
      },
      interests: [
        { icon: '✍', text: 'Technical blogging and knowledge sharing' },
        { icon: '🏸', text: 'Badminton and outdoor activities' },
        { icon: '🧭', text: 'Traveling and exploring new places' },
      ],
      experience: [
        {
          role: 'Full-stack Developer',
          period: '11/2024 — Present',
          company: 'Picon Technology · Da Nang',
          bullets: [
            'Designed and delivered microservices for Anyjob, a recruitment platform (web + mobile, team 20–30), and an event-driven payment gateway; reduced API latency by 30% through query optimization and Redis caching.',
            'Built an internal LLM knowledge assistant with RAG (pgvector), Redis task queues, and prompt/evaluation loops for document Q&A and workflow automation.',
            'Built CI/CD pipelines with GitHub Actions, Docker, and Kubernetes; mentored 2 junior developers and maintained 95%+ code-review coverage.',
          ],
          tags: ['Python', 'FastAPI', 'PostgreSQL', 'Redis', 'Apache Pulsar', 'Kubernetes', 'LLM / RAG'],
        },
        {
          role: 'Full-stack Developer · Team Lead',
          period: '04/2024 — 10/2024',
          company: 'Atech Digital · Da Nang',
          bullets: [
            'Led a 3-person team building Keytrend, a trend-intelligence service that crawls keywords, products, and sponsored listings from Amazon, Google, and Etsy and scores them to surface trending keywords.',
            'Developed REST APIs and scheduled crawling services processing 10K+ records daily; containerized with Docker and tuned PostgreSQL queries for high-throughput data flows.',
          ],
          tags: ['Python', 'Selenium', 'Node.js', 'PostgreSQL', 'Docker'],
        },
        {
          role: 'Software Developer · Team Lead',
          period: '03/2023 — 03/2024',
          company: 'Tinh Vân Software · Hanoi',
          bullets: [
            'Worked on 4 client projects and led 3 of them (teams of 4–7): a warehouse & delivery system for retail stores in India, a corporate website for a Japanese office, and an Automic-to-Stonebranch job-scheduler migration.',
            'Delivered full-stack features for a budget & P/L reporting platform (10+ members) and migrated Node.js modules to Python (Flask), improving maintainability.',
            'Owned API design, database changes, cron jobs, code review, task estimation, and deployments across concurrent delivery tracks.',
          ],
          tags: ['Python', 'Django', 'Flask', 'Node.js', 'React', 'Next.js', 'PostgreSQL', 'MongoDB'],
        },
        {
          role: 'Backend Developer · BE Team Lead',
          period: '03/2022 — 02/2023',
          company: 'Miichisoft · Hanoi',
          bullets: [
            'Led a 4-person backend team on Pcollection, a Japan-wide parking search & pricing app (17+ members): API and schema design, data encryption, cron jobs, unit tests, and AWS deployments.',
            'Built crawlers for 100+ parking-lot sources and Pachinko machine data, normalizing results into PostgreSQL and a data lake.',
          ],
          tags: ['Django', 'FastAPI', 'Selenium', 'AWS', 'Docker', 'Kubernetes'],
        },
        {
          role: 'Software Developer (AI / Computer Vision)',
          period: '03/2021 — 01/2022',
          company: 'TMT Trường Minh Thịnh · Da Nang',
          bullets: [
            'Built an advertisement-recognition pipeline for images and video with YOLOv4/v5 and TensorFlow, from crawling and labelling training data to training models and serving them via Flask.',
            'Developed an OCR pipeline for scanned books and documents: image preprocessing, line segmentation, and Latin/Vietnamese text recognition; reached 90%+ accuracy on target tasks.',
          ],
          tags: ['TensorFlow', 'YOLO', 'OpenCV', 'OCR', 'Flask'],
        },
        {
          role: 'Freelance Developer',
          period: '2019 — Present (part-time)',
          company: 'Independent / Client projects',
          bullets: [
            'Delivered small-to-medium websites, internal tools, desktop and mobile apps for direct and agency clients, in teams of 3–5 covering backend, frontend, DevOps, and production support.',
          ],
          tags: ['Django', 'FastAPI', 'Node.js', 'React', 'Next.js', 'Flutter', 'AWS', 'Azure'],
        },
      ],
      writing: [
        {
          name: 'RAG: From Basics to Advanced',
          description:
            'Free Vietnamese-language course, 5 modules and 21 lessons: embedding, chunking, hybrid search, reranking, evaluation, GraphRAG, and Agentic RAG.',
          link: 'https://ktap23k.github.io/course/rag/index.html',
        },
        {
          name: 'Outer Harness for LLM Agents',
          description:
            '14-day course on building an agent harness in Python: tool loop, memory, guardrails, tracing, evals, and multi-agent orchestration.',
          link: 'https://ktap23k.github.io/course/outer-harness/index.html',
        },
        {
          name: 'Apache Airflow 3.2.x',
          description:
            '15–20 day course from LocalExecutor to production with PostgreSQL, Redis, Celery, and Kubernetes.',
          link: 'https://ktap23k.github.io/course/airflow/index.html',
        },
        {
          name: 'Apache Kafka 4.3.x',
          description:
            '10–12 day course covering KRaft, Python producers/consumers, Kafka Connect, stream processing, and monitoring.',
          link: 'https://ktap23k.github.io/course/kafka/index.html',
        },
      ],
      projects: [
        {
          name: 'Anyjob',
          period: '11/2024 — Present',
          company: 'Picon Technology · ' + 'Recruitment platform',
          description:
            'Built hiring-platform services across authentication, candidate flows, and operational integrations using FastAPI, Authentik, Nuxt, PostgreSQL, Kubernetes, Lambda, and Flutter.',
          facts: ['Backend / Platform', 'Team 20–30', 'Web + mobile', 'Microservices'],
          tags: ['FastAPI', 'Authentik', 'Nuxt', 'PostgreSQL', 'Kubernetes', 'Microservices', 'Flutter', 'Lambda'],
          featured: true,
        },
        {
          name: 'Payment Gateway',
          period: '11/2024 — Present',
          company: 'Picon Technology · ' + 'Payment platform',
          description:
            'Developed a payment gateway backend with FastAPI, Apache Pulsar, and PostgreSQL, supporting asynchronous payment processing, transaction workflows, and service-to-service integration.',
          facts: ['Payment processing', 'Event-driven architecture', 'Async workflows'],
          tags: ['FastAPI', 'Apache Pulsar', 'PostgreSQL', 'Microservices'],
          featured: true,
        },
        {
          name: 'LLM Knowledge Assistant',
          period: '11/2024 — Present',
          company: 'Picon Technology · ' + 'Internal AI product',
          description:
            'Architected an LLM-powered assistant for document Q&A, workflow automation, and semantic knowledge search. Implemented RAG with pgvector, Redis task queues, and systematic prompt/evaluation loops to ensure high response quality and reduce hallucinations.',
          facts: ['RAG + LLM', 'Knowledge workflows', 'Prompt / eval loop', 'Vector search'],
          tags: ['FastAPI', 'LLM', 'RAG', 'pgvector', 'Redis', 'Prompt Engineering'],
          featured: true,
        },
        {
          name: 'RAG Chatbot Engine',
          period: 'Personal project',
          company: 'Open-source · Self-initiated',
          description:
            'A production-ready retrieval-augmented chatbot engine integrating OpenAI and Gemini APIs with pgvector-based semantic search, automatic document chunking, and Docker Compose deployment.',
          facts: ['Multi-provider LLM', 'Retrieval pipeline', 'Docker deployment'],
          tags: ['Go', 'pgvector', 'LLM APIs', 'Docker', 'RAG'],
        },
        {
          name: 'Keytrend',
          period: '04/2024 — 10/2024',
          company: 'Atech Digital',
          description:
            'Trend-intelligence tool that scrapes keywords, products, and sponsored listings from Amazon, Google, and Etsy, then applies scoring models to surface trending keywords. Led the team; built crawlers, APIs, database schema, cron jobs, and unit tests.',
          facts: ['Developer & Team Lead', 'Team 3', 'E-commerce data'],
          tags: ['Python', 'Selenium', 'Node.js', 'PostgreSQL', 'Docker'],
        },
        {
          name: 'Automic to Stonebranch Migration',
          period: '01/2024 — 03/2024',
          company: 'Tinh Vân Software',
          description:
            'Migrated enterprise job-scheduling workflows from Automic to Stonebranch, converting Shell and ASL scripts to Python, SBL, Shell, and C. Led the team, estimated tasks, and ran migration testing.',
          facts: ['Developer & Team Lead', 'Team 4', 'Legacy migration'],
          tags: ['Python', 'Shell', 'C', 'Automic', 'Stonebranch'],
        },
        {
          name: 'Corporate Website (Japan)',
          period: '10/2023 — 01/2024',
          company: 'Tinh Vân Software',
          description:
            'Company website for a Japanese office with CEO-facing management features. Led the team; built backend and frontend, designed APIs, reviewed code, and handled configuration and deployment.',
          facts: ['Developer & Team Lead', 'Team 4', 'Japan client'],
          tags: ['Node.js', 'Next.js', 'React', 'PHP', 'MySQL', 'Docker'],
        },
        {
          name: 'Budget Tools',
          period: '06/2023 — 12/2023',
          company: 'Tinh Vân Software',
          description:
            'Budget platform tracking expenditures and revenues for departments and stores, with monthly, quarterly, and yearly P/L reports. Built backend and frontend, migrated Node.js code to Python, designed APIs and cron jobs, and deployed.',
          facts: ['Full-stack', 'Team 10+', 'Node.js to Python'],
          tags: ['Flask', 'Node.js', 'React', 'MongoDB', 'Docker'],
        },
        {
          name: 'Warehouse & Delivery System (FL)',
          period: '03/2023 — 08/2023',
          company: 'Tinh Vân Software',
          description:
            'Inventory, warehouse, and delivery management for retail stores across regions of India, tracking inbound and outbound shipments. Led the team; designed APIs, optimized schema and query logic, built cron jobs, and deployed across environments.',
          facts: ['Developer & Team Lead', 'Team 7+', 'Logistics'],
          tags: ['Django', 'PostgreSQL', 'React', 'Docker'],
        },
        {
          name: 'Pachinko Data Crawler',
          period: '11/2022 — 02/2023',
          company: 'Miichisoft',
          description:
            'Collected Pachinko machine data from Japanese websites, processed it, and pushed it into a data lake. Built the collection, HTML parsing, normalization, and storage steps.',
          facts: ['Backend / Data', 'Team 10+', 'Japan market'],
          tags: ['FastAPI', 'Selenium', 'BeautifulSoup', 'Pandas', 'PostgreSQL', 'Docker'],
        },
        {
          name: 'Pcollection',
          period: '03/2022 — 02/2023',
          company: 'Miichisoft',
          description:
            'Parking search app for Japan that aggregates parking lots, train stations, and stores, and calculates parking prices. Led a 4-person backend team: APIs, schema design, data encryption, cron jobs, crawling 100+ sources, code review, and AWS deployment.',
          facts: ['BE Team Lead', 'Team 17+', 'Japan market'],
          tags: ['Django', 'AWS', 'Docker', 'Kubernetes', 'Selenium', 'Flutter', 'SwiftUI'],
        },
        {
          name: 'Advertisement Recognition',
          period: '07/2021 — 01/2022',
          company: 'TMT Trường Minh Thịnh',
          description:
            'Recognized advertisements in images and video and extracted their content. Crawled training images from social networks and Google Images, labelled data, and trained detection models.',
          facts: ['AI / Computer Vision', 'Team 5+'],
          tags: ['TensorFlow', 'YOLOv4/v5', 'OpenCV', 'Flask', 'Selenium'],
        },
        {
          name: 'Document Detection & Scan',
          period: '03/2021 — 09/2021',
          company: 'TMT Trường Minh Thịnh',
          description:
            'OCR system that extracts text and images from scanned books and documents. Preprocessed and labelled images, segmented text lines, and trained recognition models for Latin and Vietnamese text, including reversed text.',
          facts: ['AI / OCR', 'Team 5+'],
          tags: ['TensorFlow', 'OpenCV', 'YOLOv4/v5', 'OCR'],
        },
      ],
    },
    vi: {
      meta: {
        title: 'CV — Trần Anh Tuấn · Full-stack Developer · Python & AI/LLM',
        description:
          'CV song ngữ của Trần Anh Tuấn, lập trình viên backend và full-stack với kinh nghiệm thực chiến tích hợp AI/LLM.',
      },
      fileName: 'tran-anh-tuan-cv-vi.pdf',
      ui: {
        languageLabel: 'Ngôn ngữ',
        languageOptions: {
          en: 'English',
          vi: 'Tiếng Việt',
        },
        download: '⬇ Tải PDF',
        downloading: 'Đang tạo PDF...',
        nav: {
          home: 'Trang chủ',
          posts: 'Bài viết',
          about: 'Về tôi',
          contact: 'Liên hệ',
          cv: 'CV',
        },
        footer: {
          text: '© 2026 <strong>tuanta</strong> · Được xây dựng với ❤️ và HTML thuần',
          home: 'Trang chủ',
          posts: 'Bài viết',
        },
        sections: {
          contact: 'Liên hệ',
          skills: 'Kỹ năng chính',
          education: 'Học vấn',
          additional: 'Bổ sung',
          summaryEyebrow: 'Hồ sơ',
          summaryTitle: 'Tóm tắt chuyên môn',
          experienceEyebrow: 'Kinh nghiệm',
          experienceTitle: 'Kinh nghiệm làm việc',
          writingEyebrow: 'Chia sẻ kiến thức',
          writingTitle: 'Bài viết & khóa học',
          projectsEyebrow: 'Dự án',
          projectsTitle: 'Dự án chọn lọc',
        },
        miniGroups: {
          languages: 'Tiếng Anh',
          workflow: 'Quy trình làm việc',
          interests: 'Sở thích',
        },
        projectLink: 'Xem dự án',
        writingLink: 'Xem khóa học',
        print: {
          technologies: 'Công nghệ',
        },
      },
      profile: {
        name: 'Trần Anh Tuấn',
        initials: 'TA',
        title: 'Full-stack Developer · Python & AI/LLM',
        location: 'Đà Nẵng, Việt Nam',
      },
      contact: [
        {
          icon: '✉',
          label: 'Email',
          value: 'ktap23k@gmail.com',
          href: 'mailto:ktap23k@gmail.com',
        },
        {
          icon: '☎',
          label: 'Điện thoại',
          value: '+84 763 025 389',
          href: 'tel:+84763025389',
        },
        {
          icon: '📍',
          label: 'Địa điểm',
          value: 'Đà Nẵng, Việt Nam',
        },
        {
          icon: '🐙',
          label: 'GitHub',
          value: 'github.com/ktap23k',
          href: 'https://github.com/ktap23k',
        },
        {
          icon: '🌐',
          label: 'Portfolio',
          value: 'ktap23k.github.io',
          href: 'https://ktap23k.github.io',
        },
      ],
      summary: {
        paragraphs: [
          'Lập trình viên full-stack với hơn 7 năm kinh nghiệm (từ 2019), chuyên về Python và ứng dụng AI/LLM. Xây dựng sản phẩm trọn vẹn từ API Python, microservice, pipeline dữ liệu, frontend React/Next.js đến triển khai trên AWS và Kubernetes. Từng lead các team 3–7 người, trong đó có dự án cho khách hàng Nhật Bản và Ấn Độ. Hiện tập trung vào ứng dụng LLM: hệ thống RAG, vector search và prompt engineering.',
        ],
        highlights: [
          'Tích hợp Python & AI/LLM',
          'REST API & microservices',
          'RAG, vector search & prompt engineering',
          'Cloud, CI/CD & vận hành production',
        ],
      },
      skillGroups: [
        {
          title: 'Ngôn ngữ',
          items: ['Python', 'JavaScript / TypeScript', 'Go', 'SQL', 'Shell', 'Java', 'C/C++'],
          highlightedItems: ['Python', 'JavaScript / TypeScript'],
        },
        {
          title: 'Framework',
          items: ['FastAPI', 'Django', 'Flask', 'Node.js', 'React', 'Next.js', 'Nuxt', 'Flutter'],
        },
        {
          title: 'Dữ liệu & Lưu trữ',
          items: ['PostgreSQL', 'MySQL', 'MongoDB', 'Redis', 'SQL Server', 'Apache Pulsar', 'pgvector', 'FAISS', 'Qdrant'],
        },
        {
          title: 'Cloud & DevOps',
          items: ['Docker', 'Kubernetes', 'AWS', 'Azure', 'GitHub Actions', 'Nginx', 'Linux'],
        },
        {
          title: 'AI / ML / LLM',
          items: ['LLM APIs', 'RAG', 'Prompt Engineering', 'LangChain', 'Fine-tuning', 'TensorFlow', 'YOLO', 'OpenCV', 'MediaPipe', 'OCR'],
        },
        {
          title: 'Web Scraping',
          items: ['Selenium', 'BeautifulSoup', 'Playwright', 'Scrapy', 'Pandas', 'Large-scale data collection'],
        },
      ],
      education: [
        {
          degree: 'Kỹ sư Công nghệ Thông tin',
          period: '2018 — 2023',
          school: 'Học viện Kỹ thuật Mật mã (KMA)',
          details: [
            'Đồ án tốt nghiệp: điều khiển xe bằng cử chỉ tay.',
          ],
        },
      ],
      additional: {
        languages: ['Đọc hiểu tài liệu chuyên ngành', 'Trao đổi cơ bản'],
        workflow: ['Git', 'GitLab', 'Jira', 'Agile Scrum', 'Code review', 'Task estimation'],
      },
      interests: [
        { icon: '✍', text: 'Viết blog kỹ thuật và chia sẻ kiến thức' },
        { icon: '🏸', text: 'Cầu lông và các hoạt động ngoài trời' },
        { icon: '🧭', text: 'Du lịch và khám phá địa điểm mới' },
      ],
      experience: [
        {
          role: 'Full-stack Developer',
          period: '11/2024 — Hiện tại',
          company: 'Picon Technology · Đà Nẵng',
          bullets: [
            'Thiết kế và triển khai microservice cho Anyjob — nền tảng tuyển dụng (web + mobile, team 20–30) — và cổng thanh toán hướng sự kiện; giảm 30% độ trễ API nhờ tối ưu truy vấn và caching Redis.',
            'Xây dựng trợ lý tri thức LLM nội bộ với RAG (pgvector), Redis task queue và vòng lặp prompt/evaluation cho hỏi đáp tài liệu và tự động hóa workflow.',
            'Xây dựng pipeline CI/CD với GitHub Actions, Docker, Kubernetes; mentor 2 developer junior và duy trì tỷ lệ code review trên 95%.',
          ],
          tags: ['Python', 'FastAPI', 'PostgreSQL', 'Redis', 'Apache Pulsar', 'Kubernetes', 'LLM / RAG'],
        },
        {
          role: 'Full-stack Developer · Team Lead',
          period: '04/2024 — 10/2024',
          company: 'Atech Digital · Đà Nẵng',
          bullets: [
            'Lead nhóm 3 người xây dựng Keytrend — dịch vụ phân tích xu hướng, thu thập từ khóa, sản phẩm và sản phẩm quảng cáo từ Amazon, Google, Etsy rồi chấm điểm để tìm ra từ khóa tiềm năng.',
            'Phát triển REST API và dịch vụ crawl theo lịch xử lý 10K+ bản ghi mỗi ngày; đóng gói Docker và tối ưu truy vấn PostgreSQL cho các luồng dữ liệu lớn.',
          ],
          tags: ['Python', 'Selenium', 'Node.js', 'PostgreSQL', 'Docker'],
        },
        {
          role: 'Software Developer · Team Lead',
          period: '03/2023 — 03/2024',
          company: 'Tinh Vân Software · Hà Nội',
          bullets: [
            'Tham gia 4 dự án khách hàng, lead 3 dự án (team 4–7 người): hệ thống kho vận & giao hàng cho chuỗi cửa hàng tại Ấn Độ, website công ty cho văn phòng Nhật Bản, và chuyển đổi job scheduler từ Automic sang Stonebranch.',
            'Phát triển full-stack cho nền tảng ngân sách & báo cáo lãi/lỗ (10+ thành viên), chuyển các module Node.js sang Python (Flask) giúp dễ bảo trì hơn.',
            'Phụ trách thiết kế API, thay đổi database, cron job, review code, estimate task và deploy trên nhiều dự án song song.',
          ],
          tags: ['Python', 'Django', 'Flask', 'Node.js', 'React', 'Next.js', 'PostgreSQL', 'MongoDB'],
        },
        {
          role: 'Backend Developer · BE Team Lead',
          period: '03/2022 — 02/2023',
          company: 'Miichisoft · Hà Nội',
          bullets: [
            'Lead team backend 4 người trong dự án Pcollection — ứng dụng tìm kiếm và tính giá bãi đỗ xe toàn Nhật Bản (17+ thành viên): thiết kế API và database, mã hóa dữ liệu, cron job, unit test và deploy AWS.',
            'Xây dựng crawler cho 100+ nguồn bãi đỗ xe và dữ liệu máy Pachinko, chuẩn hóa dữ liệu vào PostgreSQL và data lake.',
          ],
          tags: ['Django', 'FastAPI', 'Selenium', 'AWS', 'Docker', 'Kubernetes'],
        },
        {
          role: 'Software Developer (AI / Computer Vision)',
          period: '03/2021 — 01/2022',
          company: 'TMT Trường Minh Thịnh · Đà Nẵng',
          bullets: [
            'Xây dựng pipeline nhận diện quảng cáo từ ảnh và video với YOLOv4/v5, TensorFlow: từ crawl, gán nhãn dữ liệu đến train model và phục vụ qua Flask.',
            'Phát triển pipeline OCR cho sách và tài liệu scan: tiền xử lý ảnh, tách dòng và nhận dạng chữ Latin/tiếng Việt; đạt độ chính xác trên 90% cho bài toán mục tiêu.',
          ],
          tags: ['TensorFlow', 'YOLO', 'OpenCV', 'OCR', 'Flask'],
        },
        {
          role: 'Freelance Developer',
          period: '2019 — Hiện tại (part-time)',
          company: 'Dự án cá nhân / khách hàng',
          bullets: [
            'Thực hiện website, công cụ nội bộ, ứng dụng desktop và mobile quy mô vừa và nhỏ cho khách hàng trực tiếp hoặc qua đối tác, team 3–5 người, đảm nhận backend, frontend, DevOps và hỗ trợ production.',
          ],
          tags: ['Django', 'FastAPI', 'Node.js', 'React', 'Next.js', 'Flutter', 'AWS', 'Azure'],
        },
      ],
      writing: [
        {
          name: 'RAG từ cơ bản đến nâng cao',
          description:
            'Khóa học miễn phí gồm 5 module, 21 bài: embedding, chunking, hybrid search, reranking, đánh giá, GraphRAG và Agentic RAG.',
          link: 'https://ktap23k.github.io/course/rag/index.html',
        },
        {
          name: 'Outer Harness cho LLM Agents',
          description:
            'Khóa học 14 ngày xây agent harness bằng Python: tool loop, memory, guardrails, tracing, evals và multi-agent orchestration.',
          link: 'https://ktap23k.github.io/course/outer-harness/index.html',
        },
        {
          name: 'Apache Airflow 3.2.x',
          description:
            'Khóa học 15–20 ngày, từ LocalExecutor đến production với PostgreSQL, Redis, Celery và Kubernetes.',
          link: 'https://ktap23k.github.io/course/airflow/index.html',
        },
        {
          name: 'Apache Kafka 4.3.x',
          description:
            'Khóa học 10–12 ngày về KRaft, Python producer/consumer, Kafka Connect, stream processing và monitoring.',
          link: 'https://ktap23k.github.io/course/kafka/index.html',
        },
      ],
      projects: [
        {
          name: 'Anyjob',
          period: '11/2024 — Hiện tại',
          company: 'Picon Technology · ' + 'Nền tảng tuyển dụng',
          description:
            'Phát triển các service cho nền tảng tuyển dụng, bao gồm xác thực, luồng ứng viên và tích hợp vận hành bằng FastAPI, Authentik, Nuxt, PostgreSQL, Kubernetes, Lambda và Flutter.',
          facts: ['Backend / Platform', 'Team 20–30', 'Web + mobile', 'Microservices'],
          tags: ['FastAPI', 'Authentik', 'Nuxt', 'PostgreSQL', 'Kubernetes', 'Microservices', 'Flutter', 'Lambda'],
          featured: true,
        },
        {
          name: 'Payment Gateway',
          period: '11/2024 — Hiện tại',
          company: 'Picon Technology · ' + 'Nền tảng thanh toán',
          description:
            'Phát triển backend cổng thanh toán với FastAPI, Apache Pulsar và PostgreSQL, hỗ trợ xử lý thanh toán bất đồng bộ, luồng giao dịch và tích hợp giữa các dịch vụ.',
          facts: ['Xử lý thanh toán', 'Kiến trúc hướng sự kiện', 'Luồng bất đồng bộ'],
          tags: ['FastAPI', 'Apache Pulsar', 'PostgreSQL', 'Microservices'],
          featured: true,
        },
        {
          name: 'LLM Knowledge Assistant',
          period: '11/2024 — Hiện tại',
          company: 'Picon Technology · ' + 'Sản phẩm AI nội bộ',
          description:
            'Thiết kế trợ lý LLM cho hỏi đáp tài liệu, tự động hóa workflow và tìm kiếm tri thức ngữ nghĩa. Triển khai RAG với pgvector, Redis queue và vòng lặp prompt/evaluation có hệ thống để đảm bảo chất lượng phản hồi cao và giảm thiểu hallucination.',
          facts: ['RAG + LLM', 'Knowledge workflows', 'Prompt / eval loop', 'Vector search'],
          tags: ['FastAPI', 'LLM', 'RAG', 'pgvector', 'Redis', 'Prompt Engineering'],
          featured: true,
        },
        {
          name: 'RAG Chatbot Engine',
          period: 'Dự án cá nhân',
          company: 'Open-source',
          description:
            'Engine chatbot retrieval-augmented sẵn sàng production, tích hợp OpenAI và Gemini API, hỗ trợ tìm kiếm ngữ nghĩa pgvector, chunking tài liệu tự động và triển khai Docker Compose.',
          facts: ['Multi-provider LLM', 'Retrieval pipeline', 'Docker deployment'],
          tags: ['Go', 'pgvector', 'LLM APIs', 'Docker', 'RAG'],
        },
        {
          name: 'Keytrend',
          period: '04/2024 — 10/2024',
          company: 'Atech Digital',
          description:
            'Công cụ phân tích xu hướng: crawl từ khóa, sản phẩm và sản phẩm quảng cáo từ Amazon, Google, Etsy rồi áp dụng mô hình chấm điểm để tìm từ khóa tiềm năng. Lead team; xây dựng crawler, API, database, cron job và unit test.',
          facts: ['Developer & Team Lead', 'Team 3', 'Dữ liệu e-commerce'],
          tags: ['Python', 'Selenium', 'Node.js', 'PostgreSQL', 'Docker'],
        },
        {
          name: 'Chuyển đổi Automic sang Stonebranch',
          period: '01/2024 — 03/2024',
          company: 'Tinh Vân Software',
          description:
            'Chuyển đổi các workflow lập lịch job doanh nghiệp từ Automic sang Stonebranch, convert script Shell và ASL sang Python, SBL, Shell, C. Lead team, estimate task và kiểm thử chuyển đổi.',
          facts: ['Developer & Team Lead', 'Team 4', 'Chuyển đổi hệ thống cũ'],
          tags: ['Python', 'Shell', 'C', 'Automic', 'Stonebranch'],
        },
        {
          name: 'Website công ty (Nhật Bản)',
          period: '10/2023 — 01/2024',
          company: 'Tinh Vân Software',
          description:
            'Website cho văn phòng tại Nhật Bản, có các chức năng quản lý dành cho CEO. Lead team; code backend và frontend, thiết kế API, review code, cấu hình và deploy.',
          facts: ['Developer & Team Lead', 'Team 4', 'Khách hàng Nhật'],
          tags: ['Node.js', 'Next.js', 'React', 'PHP', 'MySQL', 'Docker'],
        },
        {
          name: 'Budget Tools',
          period: '06/2023 — 12/2023',
          company: 'Tinh Vân Software',
          description:
            'Nền tảng quản lý thu chi cho phòng ban và cửa hàng, xuất báo cáo lãi/lỗ theo tháng, quý, năm. Code backend và frontend, chuyển code Node.js sang Python, thiết kế API và cron job, deploy.',
          facts: ['Full-stack', 'Team 10+', 'Node.js sang Python'],
          tags: ['Flask', 'Node.js', 'React', 'MongoDB', 'Docker'],
        },
        {
          name: 'Hệ thống kho vận & giao hàng (FL)',
          period: '03/2023 — 08/2023',
          company: 'Tinh Vân Software',
          description:
            'Quản lý tồn kho, kho hàng và giao hàng cho chuỗi cửa hàng tại nhiều vùng của Ấn Độ, theo dõi hàng nhập/xuất. Lead team; thiết kế API, tối ưu bảng dữ liệu và logic, xây dựng cron job và deploy nhiều môi trường.',
          facts: ['Developer & Team Lead', 'Team 7+', 'Logistics'],
          tags: ['Django', 'PostgreSQL', 'React', 'Docker'],
        },
        {
          name: 'Crawl dữ liệu Pachinko',
          period: '11/2022 — 02/2023',
          company: 'Miichisoft',
          description:
            'Thu thập dữ liệu máy Pachinko từ các website Nhật Bản, xử lý và đẩy vào data lake. Xây dựng các bước thu thập, phân tích HTML, chuẩn hóa và lưu trữ dữ liệu.',
          facts: ['Backend / Data', 'Team 10+', 'Thị trường Nhật'],
          tags: ['FastAPI', 'Selenium', 'BeautifulSoup', 'Pandas', 'PostgreSQL', 'Docker'],
        },
        {
          name: 'Pcollection',
          period: '03/2022 — 02/2023',
          company: 'Miichisoft',
          description:
            'Ứng dụng tìm kiếm bãi đỗ xe toàn Nhật Bản, tổng hợp bãi đỗ, ga tàu, cửa hàng và tính giá gửi xe. Lead team backend 4 người: API, thiết kế database, mã hóa dữ liệu, cron job, crawl 100+ nguồn, review code và deploy AWS.',
          facts: ['BE Team Lead', 'Team 17+', 'Thị trường Nhật'],
          tags: ['Django', 'AWS', 'Docker', 'Kubernetes', 'Selenium', 'Flutter', 'SwiftUI'],
        },
        {
          name: 'Nhận diện quảng cáo',
          period: '07/2021 — 01/2022',
          company: 'TMT Trường Minh Thịnh',
          description:
            'Nhận diện quảng cáo trong ảnh, video và trích xuất nội dung. Crawl ảnh huấn luyện từ mạng xã hội và Google Images, gán nhãn dữ liệu và train model phát hiện đối tượng.',
          facts: ['AI / Computer Vision', 'Team 5+'],
          tags: ['TensorFlow', 'YOLOv4/v5', 'OpenCV', 'Flask', 'Selenium'],
        },
        {
          name: 'Nhận diện & scan tài liệu',
          period: '03/2021 — 09/2021',
          company: 'TMT Trường Minh Thịnh',
          description:
            'Hệ thống OCR trích xuất chữ và hình ảnh từ sách, tài liệu scan. Tiền xử lý và gán nhãn ảnh, tách dòng chữ, train model nhận dạng chữ Latin và tiếng Việt, kể cả chữ bị đảo ngược.',
          facts: ['AI / OCR', 'Team 5+'],
          tags: ['TensorFlow', 'OpenCV', 'YOLOv4/v5', 'OCR'],
        },
      ],
    },
  },
};
