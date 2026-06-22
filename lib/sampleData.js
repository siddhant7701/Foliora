// Sample portfolio used to preview designs without generating one.
export const SAMPLE = {
  name: "Ada Lovelace",
  role: "Senior Software Engineer",
  github: { profile: { url: "https://github.com/ada", blog: "ada.dev" } },
  data: {
    tagline: "Engineer who turns hard problems into shipped products.",
    about:
      "I'm a senior engineer who loves building reliable systems and mentoring teams. I care about clean code, measurable impact, and shipping fast. This is a sample preview — your real portfolio is written by AI from your resume and GitHub.",
    skills: ["TypeScript", "Go", "React", "PostgreSQL", "Kubernetes", "gRPC", "AWS", "CI/CD"],
    caseStudies: [
      {
        title: "Payments Platform",
        tech: "Go, PostgreSQL, gRPC",
        problem: "Process 2M transactions/day with sub-100ms latency.",
        approach: "Built event-driven microservices with strong consistency guarantees and connection pooling.",
        result: "Cut p99 latency by 40% and scaled to 2M tx/day at 99.9% uptime.",
        link: "demo.ada.dev",
        url: "https://github.com/ada/pay",
        stars: 128,
      },
      {
        title: "Design System",
        tech: "React, TypeScript, Storybook",
        problem: "Inconsistent UI across 6 product teams slowed delivery.",
        approach: "Shipped a themable component library with full docs and visual tests.",
        result: "Adopted by every team; 30% faster feature delivery.",
        url: "https://github.com/ada/ds",
        stars: 64,
      },
      {
        title: "Realtime Analytics",
        tech: "ClickHouse, Kafka",
        problem: "Dashboards lagged minutes behind live data.",
        approach: "Streaming pipeline with incremental rollups and back-pressure handling.",
        result: "Sub-second dashboards over billions of rows.",
      },
    ],
  },
};
