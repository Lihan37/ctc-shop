import type { Section } from '@/lib/validation';
import './team.css';
import { RevealSection } from './site-motion';
import {
  Factory,
  Calculator,
  BriefcaseBusiness,
  Handshake,
  Truck,
  Store,
  ArrowDown,
} from 'lucide-react';

type Group = Section['teamGroups'][number];
function Members({ group }: { group: Group }) {
  return (
    <ol className="team-members">
      {group.members.map((member, index) => (
        <li className={'team-member team-level-' + member.level} key={index}>
          {group.kind === 'leadership' && (
            <span className="team-order" aria-hidden="true">
              0{index + 1}
            </span>
          )}
          <span className="team-initials" aria-hidden="true">
            {member.name
              .replace(/^Md\.\s*/, '')
              .split(' ')
              .filter(Boolean)
              .slice(0, 2)
              .map((n) => n[0])
              .join('')}
          </span>
          <div className="team-member-copy">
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
  const departmentIcons = [Factory, Calculator, BriefcaseBusiness, Handshake, Truck];
  return (
    <div className="team-section">
      <RevealSection className="section team-intro">
        {s.eyebrow && <p className="eyebrow">{s.eyebrow}</p>}
        <h2>{s.title}</h2>
        {s.body && <p className="section-description">{s.body}</p>}
        <nav className="team-jump-nav" aria-label="Team sections">
          <a href="#ctc-leadership">
            Leadership <ArrowDown size={13} />
          </a>
          <a href="#ctc-departments">
            Our departments <ArrowDown size={13} />
          </a>
          <a href="#ctc-shops">
            Our shops <ArrowDown size={13} />
          </a>
        </nav>
      </RevealSection>
      <RevealSection className="section team-leadership-section" id="ctc-leadership">
        <div className="team-section-title">
          <div>
            <p className="eyebrow">DIRECTION & DEDICATION</p>
            <h2>Meet our leadership.</h2>
          </div>
          <span className="team-section-index" aria-hidden="true">
            01 / THE PEOPLE
          </span>
        </div>
        <div className="team-leadership">
          {leadership.map((group, i) => (
            <div key={i} aria-label={group.title}>
              <Members group={group} />
            </div>
          ))}
        </div>
      </RevealSection>
      {departments.length > 0 && (
        <RevealSection className="section team-departments" id="ctc-departments">
          <div className="team-section-title">
            <div>
              <p className="eyebrow">BEHIND EVERY STEP</p>
              <h2>Many roles. One purpose.</h2>
            </div>
            <span className="team-section-index" aria-hidden="true">
              02 / OUR DEPARTMENTS
            </span>
          </div>
          <div className="team-grid">
            {departments.map((group, i) => {
              const Icon = departmentIcons[i % departmentIcons.length];
              return (
                <article className="team-group" key={i}>
                  <div className="team-group-heading">
                    <span className="team-group-icon" aria-hidden="true">
                      <Icon size={23} strokeWidth={1.4} />
                    </span>
                    <h3>{group.title}</h3>
                    <span className="team-group-count">
                      {String(group.members.length).padStart(2, '0')}{' '}
                      <span>{group.members.length === 1 ? 'person' : 'people'}</span>
                    </span>
                  </div>
                  <Members group={group} />
                </article>
              );
            })}
          </div>
        </RevealSection>
      )}
      {shops.length > 0 && (
        <RevealSection className="section team-shops" id="ctc-shops">
          <div className="team-section-title">
            <div>
              <p className="eyebrow">OUR RETAIL FAMILY</p>
              <h2>A familiar face. Every visit.</h2>
            </div>
            <p>Individual retail shops under Central Trading Corporation.</p>
          </div>
          <div className="team-shop-grid">
            {shops.map((group, i) => (
              <article className={'team-group team-shop team-shop-' + (i % 2)} key={i}>
                <div className="team-group-heading">
                  <span className="team-group-icon" aria-hidden="true">
                    <Store size={25} strokeWidth={1.4} />
                  </span>
                  <div>
                    <p className="team-shop-kicker">CTC RETAIL</p>
                    <h3>{group.title}</h3>
                  </div>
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
