import React from 'react';
import { motion } from 'framer-motion';
import { FiArrowUpRight, FiMessageSquare } from 'react-icons/fi';
import { LedgerRingIcon, SignalIcon, YieldIcon } from '../Landing/FeatureIcons';
import InfoLayout from './InfoLayout';

const REPO_URL = 'https://github.com/brendanmebson/Atlas';

const WAYS_TO_HELP = [
  { icon: <SignalIcon />, title: 'Report a bug', body: 'Tell us what you tried, what you expected, and what happened. Open an issue on GitHub.' },
  { icon: <LedgerRingIcon />, title: 'Suggest a feature', body: 'Describe the tracking problem you want solved. Concrete examples help the most.' },
  { icon: <YieldIcon />, title: 'Improve the code', body: 'Read the source on GitHub. Small fixes and clearer copy are welcome.' },
];

const Careers: React.FC = () => (
  <InfoLayout
    title="Contribute"
    crumb="Contribute"
    heading="Meridianfi is a small project."
    lead="There are no open roles. If you want to help build it, you can report bugs, suggest features, or send a change on GitHub."
    meta={
      <a className="lp-btn lp-btn--dark" href={REPO_URL} target="_blank" rel="noopener noreferrer">
        View the code on GitHub <FiArrowUpRight />
      </a>
    }
  >
    <section className="lp-section lp-section--soft" style={{ paddingTop: 100, paddingBottom: 100 }}>
      <div className="lp-container">
        <div className="lp-head"><h2 className="lp-h2">Ways to help</h2></div>
        <div className="lp-perks">
          {WAYS_TO_HELP.map((p, i) => (
            <motion.div key={p.title} className="lp-perk" initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.6, delay: i * 0.08 }}>
              {p.icon}<h3>{p.title}</h3><p>{p.body}</p>
            </motion.div>
          ))}
        </div>
        <p className="lp-sub" style={{ marginTop: 40 }}>
          <FiMessageSquare /> Questions first? The <a href={`${REPO_URL}/issues`} target="_blank" rel="noopener noreferrer">issue tracker</a> is the best place to ask.
        </p>
      </div>
    </section>
  </InfoLayout>
);

export default Careers;
