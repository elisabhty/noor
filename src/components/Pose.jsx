// Les gestes de la prière et des ablutions : une silhouette sans visage, vue de profil ou de dos (la droite est à droite).
const ROBE = '#f7f0e0', ARM = '#d9cba6', HEAD = '#c9b88d', MAT = '#1f5a53', EDGE = '#f4bd50', WATER = '#7fd3ea';
const st = (stroke, w) => ({ fill: 'none', stroke, strokeWidth: w, strokeLinecap: 'round', strokeLinejoin: 'round' });
const Mat = ({ side = true }) => (side ? <g><path d="M24 183h152" {...st(MAT, 9)} /><path d="M34 183h132" {...st(EDGE, 1.6)} strokeDasharray="1 7" /></g> : <g><path d="M58 183h84" {...st(MAT, 9)} /><path d="M66 183h68" {...st(EDGE, 1.6)} strokeDasharray="1 7" /></g>);
const Head = ({ x, y }) => <circle cx={x} cy={y} r="16" fill={HEAD} />;
const Robe = () => <path d="M100 62c17 0 25 7 27 20l9 92c.4 4-2 6-6 6H70c-4 0-6.4-2-6-6l9-92c2-13 10-20 27-20Z" fill={ROBE} />;
const Arrow = ({ d, tip }) => <g {...st(EDGE, 4)}><path d={d} /><path d={tip} /></g>;

const POSES = {
  raise: <><Mat side={false} /><Robe /><Head x={100} y={46} /><path d="M78 80 62 92 66 50" {...st(ARM, 13)} /><path d="M122 80l16 12-4-42" {...st(ARM, 13)} /></>,
  fold: <><Mat side={false} /><Robe /><Head x={100} y={46} /><path d="M78 80 73 108l33-3" {...st(ARM, 13)} /><path d="M122 80l5 30-33 4" {...st(ARM, 13)} /></>,
  stand: <><Mat side={false} /><Robe /><Head x={100} y={46} /><path d="M77 80 69 128" {...st(ARM, 13)} /><path d="M123 80l8 48" {...st(ARM, 13)} /></>,
  bow: <><Mat /><path d="M72 163V104" {...st(ROBE, 32)} /><path d="M74 98 128 94" {...st(ROBE, 32)} /><path d="M124 100 100 128 76 136" {...st(ARM, 13)} /><Head x={157} y={92} /></>,
  prostrate: <><Mat /><path d="M40 170h40" {...st(ARM, 14)} /><path d="M82 162 72 132" {...st(ROBE, 32)} /><path d="M74 130 122 154" {...st(ROBE, 30)} /><path d="M124 150l14 22h18" {...st(ARM, 12)} /><Head x={146} y={161} /></>,
  sit: <><Mat /><path d="M50 172h46" {...st(ARM, 14)} /><path d="M70 156h44" {...st(ROBE, 28)} /><path d="M70 150 74 98" {...st(ROBE, 32)} /><path d="M76 98 90 132 116 143" {...st(ARM, 13)} /><Head x={78} y={62} /></>,
  chair: <><Mat /><path d="M64 178V120h52v58M64 120V84" {...st(MAT, 7)} /><path d="M82 118h36M118 120v48" {...st(ROBE, 27)} /><path d="M82 118 84 78" {...st(ROBE, 32)} /><path d="M86 80 96 108 118 114" {...st(ARM, 13)} /><Head x={87} y={44} /></>,
  chairraise: <><Mat /><path d="M64 178V120h52v58M64 120V84" {...st(MAT, 7)} /><path d="M82 118h36M118 120v48" {...st(ROBE, 27)} /><path d="M82 118 84 78" {...st(ROBE, 32)} /><path d="M86 82l22 8 2-38" {...st(ARM, 13)} /><Head x={85} y={44} /></>,
  chairbow: <><Mat /><path d="M64 178V120h52v58M64 120V84" {...st(MAT, 7)} /><path d="M82 118h36M118 120v48" {...st(ROBE, 27)} /><path d="M82 116 102 82" {...st(ROBE, 32)} /><path d="M104 86l4 20 14 8" {...st(ARM, 13)} /><Head x={119} y={52} /></>,
  chairlow: <><Mat /><path d="M64 178V120h52v58M64 120V84" {...st(MAT, 7)} /><path d="M82 118h36M118 120v48" {...st(ROBE, 27)} /><path d="M82 114 118 92" {...st(ROBE, 32)} /><path d="M112 100l6 12 8 4" {...st(ARM, 13)} /><Head x={144} y={78} /></>,
  right: <><Mat side={false} /><path d="M100 92c16 0 22 8 24 18l16 60c1 5-1 8-6 8H66c-5 0-7-3-6-8l16-60c2-10 8-18 24-18Z" fill={ROBE} /><Head x={104} y={72} /><Arrow d="M88 44c14-9 34-6 44 8" tip="M134 40l-1 13-13-1" /></>,
  left: <><Mat side={false} /><path d="M100 92c16 0 22 8 24 18l16 60c1 5-1 8-6 8H66c-5 0-7-3-6-8l16-60c2-10 8-18 24-18Z" fill={ROBE} /><Head x={96} y={72} /><Arrow d="M112 44c-14-9-34-6-44 8" tip="M66 40l1 13 13-1" /></>,
};
export const Pose = ({ name, size = 190, className = '' }) => <svg key={name} style={{ width: `min(${size}px, 27vh)`, aspectRatio: '10 / 9' }} viewBox="0 14 200 180" className={`fade ${className}`} aria-hidden>{POSES[name]}</svg>;

// Où passe l'eau : la zone s'éclaire.
const Glow = ({ children }) => <g className="noor-halo-live" style={{ animation: 'none' }}>{children}</g>;
const Drop = ({ x, y, s = 1 }) => <path d="M0-9C5-3 7 0 7 4a7 7 0 0 1-14 0c0-4 2-7 7-13Z" transform={`translate(${x} ${y}) scale(${s})`} fill={WATER} />;
const ZONES = {
  heart: <Glow><circle cx="100" cy="98" r="13" fill={EDGE} opacity=".35" /><path d="M100 106c-9-6-12-10-9-15 2-3 7-3 9 1 2-4 7-4 9-1 3 5 0 9-9 15Z" fill={EDGE} /></Glow>,
  hands: <Glow><circle cx="69" cy="133" r="11" fill={WATER} /><circle cx="131" cy="133" r="11" fill={WATER} /><Drop x={50} y={122} /><Drop x={150} y={122} /></Glow>,
  mouth: <Glow><ellipse cx="100" cy="54" rx="7" ry="4" fill={WATER} /><Drop x={126} y={54} /><Drop x={138} y={44} s={0.7} /></Glow>,
  nose: <Glow><path d="M100 40v8h5" {...st(WATER, 4.5)} /><Drop x={126} y={46} /><Drop x={138} y={36} s={0.7} /></Glow>,
  face: <Glow><circle cx="100" cy="45" r="17" fill={WATER} /><Drop x={129} y={40} /><Drop x={71} y={40} /></Glow>,
  arms: <Glow><path d="M74 104 69 130" {...st(WATER, 14)} /><path d="M126 104l5 26" {...st(WATER, 14)} /><Drop x={48} y={112} /><Drop x={152} y={112} /></Glow>,
  head: <Glow><path d="M84 44a16 16 0 0 1 32 0" fill={WATER} stroke={WATER} strokeWidth="3" /><Drop x={100} y={14} /></Glow>,
  feet: <Glow><path d="M80 181h-8M120 181h8" {...st(WATER, 14)} /><Drop x={50} y={172} /><Drop x={150} y={172} /></Glow>,
};
export const Wash = ({ zone, size = 190 }) => (
  <svg key={zone} width={size} height={size} viewBox="0 0 200 200" className="fade" aria-hidden>
    <path d="M84 170v11M116 170v11" {...st(HEAD, 12)} /><path d="M100 62c17 0 25 7 27 20l7 82c.4 4-2 6-6 6H72c-4 0-6-2-6-6l7-82c2-13 10-20 27-20Z" fill={ROBE} /><circle cx="100" cy="45" r="16" fill={HEAD} />
    <path d="M77 80 69 130" {...st(ARM, 13)} /><path d="M123 80l8 50" {...st(ARM, 13)} />{ZONES[zone]}
  </svg>
);
