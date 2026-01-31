
import React from 'react';
import { ThreatLevel } from '../types';

interface Props {
  level: ThreatLevel;
}

const ThreatBadge: React.FC<Props> = ({ level }) => {
  const configs = {
    [ThreatLevel.LOW]: { bg: 'bg-emerald-500/10', text: 'text-emerald-400', border: 'border-emerald-500/30', label: 'Low Threat' },
    [ThreatLevel.MEDIUM]: { bg: 'bg-yellow-500/10', text: 'text-yellow-400', border: 'border-yellow-500/30', label: 'Medium Threat' },
    [ThreatLevel.HIGH]: { bg: 'bg-orange-500/10', text: 'text-orange-400', border: 'border-orange-500/30', label: 'High Threat' },
    [ThreatLevel.CRITICAL]: { bg: 'bg-red-500/10', text: 'text-red-400', border: 'border-red-500/30', label: 'Critical Threat' },
  };

  const config = configs[level];

  return (
    <span className={`px-3 py-1 rounded-full text-xs font-bold border ${config.bg} ${config.text} ${config.border} uppercase tracking-widest`}>
      {config.label}
    </span>
  );
};

export default ThreatBadge;
