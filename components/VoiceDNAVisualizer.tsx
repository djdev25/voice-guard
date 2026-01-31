
import React from 'react';
import {
  Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer
} from 'recharts';
import { VoiceDNAProfile } from '../types';

interface Props {
  dna: VoiceDNAProfile;
}

const VoiceDNAVisualizer: React.FC<Props> = ({ dna }) => {
  const data = [
    { subject: 'Pitch Variance', A: dna.pitchVariance, fullMark: 100 },
    { subject: 'Breathing', A: dna.breathingPattern, fullMark: 100 },
    { subject: 'Rhythm', A: dna.rhythmRegularity, fullMark: 100 },
    { subject: 'Emotion', A: dna.emotionalDepth, fullMark: 100 },
    { subject: 'Noise Sig.', A: dna.noiseProfile, fullMark: 100 },
  ];

  return (
    <div className="w-full h-64 md:h-80 bg-slate-900/50 rounded-xl p-4 border border-slate-700/50">
      <h3 className="text-sm font-semibold text-slate-400 mb-2 uppercase tracking-wider">Voice DNA Spectrum</h3>
      <ResponsiveContainer width="100%" height="90%">
        <RadarChart cx="50%" cy="50%" outerRadius="80%" data={data}>
          <PolarGrid stroke="#334155" />
          <PolarAngleAxis dataKey="subject" tick={{ fill: '#94a3b8', fontSize: 12 }} />
          <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
          <Radar
            name="Voice DNA"
            dataKey="A"
            stroke="#22d3ee"
            fill="#22d3ee"
            fillOpacity={0.4}
          />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
};

export default VoiceDNAVisualizer;
