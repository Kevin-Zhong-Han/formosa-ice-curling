// Game configuration, dimensions, palette, and tuning constants for Formosa Ice.

const CANVAS_W = 1280;
const CANVAS_H = 800;

const HUD_TOP_H = 120;
const STALL_TOP = 120;
const STALL_BOTTOM = 170;

const RINK_LEFT = 40;
const RINK_RIGHT = 1240;
const RINK_TOP = 170;
const RINK_BOTTOM = 660;
const RINK_W = RINK_RIGHT - RINK_LEFT;
const RINK_H = RINK_BOTTOM - RINK_TOP;

const HACK_X = 110;
const HACK_Y = 415;
const HOG_X = 430;
const HOUSE_X = 1000;
const HOUSE_Y = 415;
const BACK_X = 1190;

const HOUSE_RADII = [190, 127, 63, 16];
const STONE_RADIUS = 25;

const STONES_PER_TEAM = 5;
const TOTAL_ENDS = 4;

const PHYS_DT = 1 / 240;
const PHYS_MAX_STEPS_PER_FRAME = 8;
const BASE_FRICTION = 180;
const CURL_RATE = 36;
const CURL_MIN_SPEED = 60;
const SWEEP_FRICTION_MULT = 0.88;
const SWEEP_CURL_MULT = 0.5;
const RESTITUTION = 0.9;
const STOP_SPEED = 2.2;
const MAX_SLIDE_TIME = 12;

const SWEEP_MAX_ENERGY = 100;
const SWEEP_DRAIN_RATE = 34;
const SWEEP_RECHARGE_RATE = 22;
const SWEEP_WIGGLE_BONUS = 14;

const POWER_STOP_MIN_X = 330;
const POWER_STOP_MID_X = 1000;
const POWER_STOP_MAX_X = 1800;
const POWER_MID = 60;

const COLORS = {
  nightBg: '#171F45',
  nightDeep: '#101633',
  ice: '#E6F5F9',
  iceEdge: '#C7E2EC',
  lineHog: '#C93B3B',
  lineCenter: '#7EAEC2',
  lineBack: '#2D436E',
  houseOuter: '#1F7A8C',
  houseWhite: '#FFFFFF',
  houseMid: '#86CBA6',
  houseButton: '#D9A441',
  granite: '#454B5C',
  graniteBand: '#646C80',
  redTeam: '#E03131',
  redDark: '#9E1C1C',
  redHandle: '#F5C443',
  goldTeam: '#F2B705',
  goldDark: '#B37B00',
  goldHandle: '#E2E8F0',
  lanternRed: '#E8402A',
  lanternGold: '#FFC857',
  sweepBlue: '#2563C9',
  stampRed: '#C92A2A',
  woodDark: '#3A2314',
  woodMid: '#5C3820',
  woodLight: '#7E5132',
  panelBg: '#23160D',
  textLight: '#F8FAFC',
  textWarm: '#FFE8B3',
  textMuted: '#A8B5D1',
};

const FONT_STACK = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif';

const ICE_CONDITIONS = {
  NORMAL: { id: 'NORMAL', label: 'NORMAL ICE', zh: '平穩冰', frictionMult: 1.0, curlMult: 1.0 },
  FAST: { id: 'FAST', label: 'FAST ICE', zh: '快冰', frictionMult: 0.9, curlMult: 1.0 },
  STICKY: { id: 'STICKY', label: 'STICKY ICE', zh: '黏冰', frictionMult: 1.1, curlMult: 1.0 },
  SWINGY: { id: 'SWINGY', label: 'SWINGY ICE', zh: '大彎', frictionMult: 1.0, curlMult: 1.3 },
};

const DIFFICULTIES = {
  easy: { id: 'easy', label: 'Easy', vendor: 'A-Mei (Shaved Ice)', angleNoiseDeg: 1.2, powerNoise: 5.0 },
  normal: { id: 'normal', label: 'Normal', vendor: 'Boss Lin (Bubble Tea)', angleNoiseDeg: 0.6, powerNoise: 2.5 },
  hard: { id: 'hard', label: 'Hard', vendor: 'Grandpa Skip (Fried Chicken)', angleNoiseDeg: 0.25, powerNoise: 1.0 },
};
