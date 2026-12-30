import React from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { FiArrowUpRight, FiBarChart2, FiHelpCircle, FiPieChart } from 'react-icons/fi';
import { TOOLS } from '../../tools/definitions';
import type { ToolCategory } from '../../tools/types';
import './home.css';

const CATEGORY_ORDER: ToolCategory[] = ['Position and risk', 'Returns', 'Staking and yield', 'Converters', 'Market', 'Advanced'];

const START_LINKS = [
  { to: '/tracker', title: 'Portfolio tracker', text: 'Log buys and sells and see your gains.', icon: <FiPieChart /> },
  { to: '/markets', title: 'Markets', text: 'The largest coins with live prices.', icon: <FiBarChart2 /> },
  { to: '/help', title: 'Help', text: 'Answers about the tracker, your data and prices.', icon: <FiHelpCircle /> },
];

const Home: React.FC = () => {
  const groups = CATEGORY_ORDER.map((category) => ({ category, tools: TOOLS.filter((tool) => tool.category === category) })).filter((g) => g.tools.length > 0);

  return (
    <div className="hm">
      <header className="hm-hero">
        <p className="hm-hero__eyebrow">Welcome to Meridianfi</p>
        <h1>Your crypto toolkit.</h1>
        <p className="hm-hero__lead">
          {TOOLS.length} tools, all free. Everything runs in your browser. Results are estimates, not financial or tax advice.
        </p>
      </header>

      <section className="hm-start" aria-label="Start here">
        {START_LINKS.map(({ to, title, text, icon }) => (
          <RouterLink key={to} to={to} className="hm-start__card">
            <span className="hm-start__icon">{icon}</span>
            <b>{title}</b>
            <span>{text}</span>
            <FiArrowUpRight className="hm-start__go" />
          </RouterLink>
        ))}
      </section>

      {groups.map(({ category, tools }) => (
        <section key={category} className="hm-group">
          <div className="hm-group__head">
            <h2>{category}</h2>
            <span>{tools.length} {tools.length === 1 ? 'tool' : 'tools'}</span>
          </div>
          <div className="hm-tools">
            {tools.map((tool) => (
              <RouterLink key={tool.id} to={`/tools/${tool.id}`} className="hm-tool">
                <b>{tool.name}</b>
                <span>{tool.description}</span>
              </RouterLink>
            ))}
          </div>
        </section>
      ))}

    </div>
  );
};

export default Home;
