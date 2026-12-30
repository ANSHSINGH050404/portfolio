import { SITE, PROJECTS, STACK_PILLS } from "../../constants";
import { POSTS } from "../../constants/posts";

/**
 * llms.txt — a plain-text summary for AI crawlers and answer engines.
 *
 * It is a convention some crawlers already look for, and unlike a robots
 * file it says who this is and what the work is, in a form a model can read
 * without parsing the page. Kept in sync with the site by importing the
 * same constants the UI uses.
 */
export const dynamic = "force-static";

export function GET() {
  const projects = PROJECTS.map(
    (p) =>
      `- ${p.title} (${p.subtitle}) — ${p.desc}\n  Stack: ${p.stack.join(", ")}\n  ${p.linkLabel ?? "Live"}: ${p.link}`,
  ).join("\n");

  const body = `# ${SITE.name}

> ${SITE.description}

${SITE.url}

## Profile

Full-stack and agentic AI engineer. Builds production AI products end to end:
agentic workflows, RAG systems, real-time applications, and Next.js platforms.

- Location: ${SITE.location}
- Email: ${SITE.email}
- GitHub: ${SITE.socials.github}
- Twitter: ${SITE.socials.twitter}

## Selected work

${projects}

## Stack

${STACK_PILLS.join(", ")}

## Writing

${POSTS.map((post) => `- ${post.title} — ${post.summary}\n  ${SITE.url}/blog/${post.slug}`).join("\n")}

## Notes

- The interactive terminal and command palette on the site are the fastest way
  to browse the project list and the pull request history.
- The site is a single page; there is no separate documentation site.
`;

  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
    },
  });
}
