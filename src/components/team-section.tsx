import type { Section } from '@/lib/validation';
import { RevealSection } from './site-motion';

type Group = Section['teamGroups'][number];
function Members({ group }: { group: Group }) {
  return (
    <ol className="team-members">
      {group.members.map((member, index) => (
        <li className={'team-member team-level-' + member.level} key={index}>
          <span className="team-initials" aria-hidden="true">
            {member.name
              .replace(/^Md\.\s*/, '')
              .split(' ')
              .filter(Boolean)
              .slice(0, 2)
              .map((n) => n[0])
              .join('')}
          </span>
          <div>
            <h4>{member.name}</h4>
            <p>{member.role}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
export function TeamSection({ section: s }: { section: Section }) {
  const leadership = s.teamGroups.filter((g) => g.kind === 'leadership');
  const departments = s.teamGroups.filter((g) => g.kind === 'department');
  const shops = s.teamGroups.filter((g) => g.kind === 'shop');
  return (
    <div className="team-section">
      <RevealSection className="section team-intro">
        {s.eyebrow && <p className="eyebrow">{s.eyebrow}</p>}
        <h2>{s.title}</h2>
        {s.body && <p className="section-description">{s.body}</p>}
        <div className="team-leadership">
          {leadership.map((group, i) => (
            <div key={i} aria-label={group.title}>
              <Members group={group} />
            </div>
          ))}
        </div>
      </RevealSection>
      {departments.length > 0 && (
        <RevealSection className="section team-departments">
          <div className="team-grid">
            {departments.map((group, i) => (
              <article className="team-group" key={i}>
                <div className="team-group-heading">
                  <span aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                  <h3>{group.title}</h3>
                </div>
                <Members group={group} />
              </article>
            ))}
          </div>
        </RevealSection>
      )}
      {shops.length > 0 && (
        <RevealSection className="section team-shops">
          <div className="section-heading">
            <div>
              <p className="eyebrow">OUR RETAIL FAMILY</p>
              <h2>Our shops</h2>
            </div>
            <p>Individual retail shops under Central Trading Corporation.</p>
          </div>
          <div className="team-shop-grid">
            {shops.map((group, i) => (
              <article className={'team-group team-shop team-shop-' + (i % 2)} key={i}>
                <div className="team-group-heading">
                  <h3>{group.title}</h3>
                </div>
                <Members group={group} />
              </article>
            ))}
          </div>
        </RevealSection>
      )}
    </div>
  );
}
