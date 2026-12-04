import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  BookOpen,
  X,
  Layers,
  ArrowUpRight,
  MapPin,
  ArrowRight,
  CalendarDays,
  Users,
  Route
} from 'lucide-react';
// portfolioConfig decoupled for standalone usage
const portfolioConfig = null;
import './Bookshelf.css';

// 30 Curated Luxury Monograph Themes with rich bespoke palettes matching the reference books
export const BOOK_THEMES = [
  {
    // 01: White Swiss Monograph (Exact match to "How To" reference book!)
    bg: '#1a1918',
    coverBg: '#ffffff',
    coverText: '#0a0a0a',
    spineBg: 'linear-gradient(90deg, #e3ded5 0%, #ffffff 38%, #d9d3c5 100%)',
    spineText: '#0a0a0a',
    accentColor: '#e63946', // Vibrant Swiss Red like "Michael Bierut"
    tag: 'EDITION 01',
    subtitle: 'Swiss typography & design systems',
    type: 'white-swiss',
  },
  {
    // 02: Obsidian UX Monograph (Exact match to "Principles of UX" reference book!)
    bg: '#111111',
    coverBg: '#151413',
    coverText: '#f5f5f5',
    spineBg: 'linear-gradient(90deg, #0d0c0c 0%, #1c1b1a 45%, #090808 100%)',
    spineText: '#f5f5f5',
    accentColor: '#a1a1aa',
    tag: 'MONOGRAPH 02',
    subtitle: 'Universal principles of interaction',
    type: 'black-wireframe',
  },
  {
    // 03: Bauhaus Crimson (Rich Architectural Red)
    bg: '#2b0c0a',
    coverBg: '#d83120',
    coverText: '#ffffff',
    spineBg: 'linear-gradient(90deg, #99190d 0%, #d83120 45%, #7a1106 100%)',
    spineText: '#ffffff',
    accentColor: '#fde047',
    tag: 'BAUHAUS 03',
    subtitle: 'Form follows function & state',
    type: 'bauhaus',
  },
  {
    // 04: Camel Tan Leather (Luxury Editorial Monograph)
    bg: '#2d180c',
    coverBg: '#a86536',
    coverText: '#fff7ed',
    spineBg: 'linear-gradient(90deg, #7a401c 0%, #a86536 45%, #5a2c10 100%)',
    spineText: '#fff7ed',
    accentColor: '#fef08a',
    tag: 'ATELIER 04',
    subtitle: 'Digital commerce & engineering',
    type: 'leather',
  },
  {
    // 05: Cosmic Midnight Navy (Deep Space Monograph)
    bg: '#0a1220',
    coverBg: '#121e36',
    coverText: '#ffffff',
    spineBg: 'linear-gradient(90deg, #09101d 0%, #162542 45%, #060b14 100%)',
    spineText: '#ffffff',
    accentColor: '#38bdf8',
    tag: 'COSMIC 05',
    subtitle: '3D generative particle physics',
    type: 'navy-cosmic',
  },
  {
    // 06: Terracotta Ochre (Mediterranean Warm Architectural)
    bg: '#2d150d',
    coverBg: '#c85a32',
    coverText: '#fff8f2',
    spineBg: 'linear-gradient(90deg, #943a18 0%, #c85a32 45%, #73280c 100%)',
    spineText: '#fff8f2',
    accentColor: '#fed7aa',
    tag: 'CHRONO 06',
    subtitle: 'Mechanical motion & SVG engine',
    type: 'terracotta',
  },
  {
    // 07: Kinfolk Linen Cream (Fine Art Monograph)
    bg: '#22201d',
    coverBg: '#ede7dc',
    coverText: '#181716',
    spineBg: 'linear-gradient(90deg, #d3cbbe 0%, #ede7dc 45%, #bebaa8 100%)',
    spineText: '#181716',
    accentColor: '#e11d48',
    tag: 'STUDIO 07',
    subtitle: 'Minimalist creative code & 2D',
    type: 'linen',
  },
  {
    // 08: Deep Racing Emerald (Prestige Leather & Gold)
    bg: '#0c1a12',
    coverBg: '#183424',
    coverText: '#f5f0e6',
    spineBg: 'linear-gradient(90deg, #0d1e14 0%, #183424 45%, #08130d 100%)',
    spineText: '#f5f0e6',
    accentColor: '#eab308',
    tag: 'APPARATUS 08',
    subtitle: 'Algorithms & intelligent interfaces',
    type: 'emerald',
  },
  {
    // 09: Industrial Graphite (Modernist Engineering)
    bg: '#141618',
    coverBg: '#23262a',
    coverText: '#ffffff',
    spineBg: 'linear-gradient(90deg, #151719 0%, #2a2e33 45%, #101113 100%)',
    spineText: '#ffffff',
    accentColor: '#f97316',
    tag: 'SYSTEMS 09',
    subtitle: 'Terminal CLI & developer tools',
    type: 'graphite',
  },
  {
    // 10: Royal Cobalt Blue
    bg: '#0c1630',
    coverBg: '#1d3fa6',
    coverText: '#ffffff',
    spineBg: 'linear-gradient(90deg, #12286b 0%, #1d3fa6 45%, #0d1d52 100%)',
    spineText: '#ffffff',
    accentColor: '#facc15',
    tag: 'CHRONICLE 10',
    subtitle: 'Fullstack networks & architecture',
    type: 'cobalt',
  },
  {
    // 11: Bordeaux Burgundy Wine
    bg: '#240710',
    coverBg: '#581326',
    coverText: '#fdf2f4',
    spineBg: 'linear-gradient(90deg, #380b18 0%, #581326 45%, #290610 100%)',
    spineText: '#fdf2f4',
    accentColor: '#fde047',
    tag: 'EDITION 11',
    subtitle: 'Vintage editorial & storytelling',
    type: 'burgundy',
  },
  {
    // 12: Aegean Cyan / Teal
    bg: '#081c22',
    coverBg: '#0e4a5b',
    coverText: '#ffffff',
    spineBg: 'linear-gradient(90deg, #072e39 0%, #0e4a5b 45%, #051e25 100%)',
    spineText: '#ffffff',
    accentColor: '#38bdf8',
    tag: 'VOLUME 12',
    subtitle: 'Real-time sync & reactive data',
    type: 'teal',
  },
  {
    // 13: Imperial Mulberry Plum
    bg: '#1e0c24',
    coverBg: '#4a1d59',
    coverText: '#fdf4ff',
    spineBg: 'linear-gradient(90deg, #31113c 0%, #4a1d59 45%, #220a2a 100%)',
    spineText: '#fdf4ff',
    accentColor: '#e879f9',
    tag: 'TOME 13',
    subtitle: 'Cognitive models & agentic flows',
    type: 'plum',
  },
  {
    // 14: Nordic Pine Forest
    bg: '#0b1c16',
    coverBg: '#1a3d31',
    coverText: '#f0fdf4',
    spineBg: 'linear-gradient(90deg, #10261e 0%, #1a3d31 45%, #0a1813 100%)',
    spineText: '#f0fdf4',
    accentColor: '#4ade80',
    tag: 'ARCHIVE 14',
    subtitle: 'Distributed systems & telemetry',
    type: 'pine',
  },
  {
    // 15: Burnt Rust Sienna
    bg: '#291008',
    coverBg: '#8c351b',
    coverText: '#fff7ed',
    spineBg: 'linear-gradient(90deg, #59200f 0%, #8c351b 45%, #421609 100%)',
    spineText: '#fff7ed',
    accentColor: '#fbbf24',
    tag: 'FOLIO 15',
    subtitle: 'Resilient database schemas & RLS',
    type: 'sienna',
  },
  {
    // 16: Espresso Mocha Noir
    bg: '#1c120c',
    coverBg: '#332017',
    coverText: '#fef3c7',
    spineBg: 'linear-gradient(90deg, #21140e 0%, #332017 45%, #170d09 100%)',
    spineText: '#fef3c7',
    accentColor: '#f59e0b',
    tag: 'COMPENDIUM 16',
    subtitle: 'High-concurrency microservices',
    type: 'espresso',
  },
  {
    // 17: Prussian Deep Blue
    bg: '#081426',
    coverBg: '#132847',
    coverText: '#f0f9ff',
    spineBg: 'linear-gradient(90deg, #0b1a2e 0%, #132847 45%, #07111f 100%)',
    spineText: '#f0f9ff',
    accentColor: '#60a5fa',
    tag: 'MANUAL 17',
    subtitle: 'Machine perception & deep learning',
    type: 'prussian',
  },
  {
    // 18: Warm Saffron Ochre
    bg: '#261b07',
    coverBg: '#b47717',
    coverText: '#fffbeb',
    spineBg: 'linear-gradient(90deg, #784e0e 0%, #b47717 45%, #593908 100%)',
    spineText: '#fffbeb',
    accentColor: '#fef08a',
    tag: 'CATALOGUE 18',
    subtitle: 'Creative computing & generative UI',
    type: 'saffron',
  },
  {
    // 19: Rose Copper / Coral
    bg: '#240f14',
    coverBg: '#822f3e',
    coverText: '#fff1f2',
    spineBg: 'linear-gradient(90deg, #571e28 0%, #822f3e 45%, #3d141b 100%)',
    spineText: '#fff1f2',
    accentColor: '#fda4af',
    tag: 'LEDGER 19',
    subtitle: 'Design tokens & interface craft',
    type: 'coral',
  },
  {
    // 20: Dark Slate Concrete
    bg: '#13171b',
    coverBg: '#252e36',
    coverText: '#f8fafc',
    spineBg: 'linear-gradient(90deg, #171d23 0%, #252e36 45%, #101418 100%)',
    spineText: '#f8fafc',
    accentColor: '#a3e635',
    tag: 'INDEX 20',
    subtitle: 'Cloud infrastructure & containers',
    type: 'slate',
  },
  {
    // 21: Amethyst Royal Purple
    bg: '#180a24',
    coverBg: '#3f1a5e',
    coverText: '#faf5ff',
    spineBg: 'linear-gradient(90deg, #28103c 0%, #3f1a5e 45%, #1c0a2b 100%)',
    spineText: '#faf5ff',
    accentColor: '#c084fc',
    tag: 'CODEX 21',
    subtitle: 'Modern compiler design & parsing',
    type: 'amethyst',
  },
  {
    // 22: Antique Olive Herb
    bg: '#181b0a',
    coverBg: '#3e4719',
    coverText: '#fefce8',
    spineBg: 'linear-gradient(90deg, #272d0e 0%, #3e4719 45%, #1b2009 100%)',
    spineText: '#fefce8',
    accentColor: '#fde047',
    tag: 'FIELD GUIDE 22',
    subtitle: 'Embedded firmware & robotics',
    type: 'olive',
  },
  {
    // 23: Amber Whiskey Cognac
    bg: '#241407',
    coverBg: '#78380e',
    coverText: '#fffbeb',
    spineBg: 'linear-gradient(90deg, #4f2308 0%, #78380e 45%, #381804 100%)',
    spineText: '#fffbeb',
    accentColor: '#fbbf24',
    tag: 'ANNALS 23',
    subtitle: 'Decentralized consensus & nodes',
    type: 'cognac',
  },
  {
    // 24: Storm Blue-Grey
    bg: '#101720',
    coverBg: '#1e2d3d',
    coverText: '#f1f5f9',
    spineBg: 'linear-gradient(90deg, #131d27 0%, #1e2d3d 45%, #0d141b 100%)',
    spineText: '#f1f5f9',
    accentColor: '#38bdf8',
    tag: 'DISPATCH 24',
    subtitle: 'Security cryptography & auth',
    type: 'storm',
  },
  {
    // 25: Alabaster Warm Pearl
    bg: '#1c1b18',
    coverBg: '#f4efe6',
    coverText: '#181716',
    spineBg: 'linear-gradient(90deg, #d8d1c5 0%, #f4efe6 45%, #c5bea0 100%)',
    spineText: '#181716',
    accentColor: '#2563eb',
    tag: 'EDITION 25',
    subtitle: 'Human-computer interactions',
    type: 'alabaster',
  },
  {
    // 26: Vibrant Vermilion Orange
    bg: '#2b1006',
    coverBg: '#c2410c',
    coverText: '#fff7ed',
    spineBg: 'linear-gradient(90deg, #7c2d12 0%, #c2410c 45%, #541c09 100%)',
    spineText: '#fff7ed',
    accentColor: '#fde047',
    tag: 'ATLAS 26',
    subtitle: 'Rapid prototyping & animation',
    type: 'vermilion',
  },
  {
    // 27: Deep Indigo Ink
    bg: '#0e0e24',
    coverBg: '#21215a',
    coverText: '#ffffff',
    spineBg: 'linear-gradient(90deg, #15153b 0%, #21215a 45%, #0e0e27 100%)',
    spineText: '#ffffff',
    accentColor: '#818cf8',
    tag: 'REPERTORY 27',
    subtitle: 'Asynchronous workers & queues',
    type: 'indigo',
  },
  {
    // 28: Matcha Moss Green
    bg: '#101a0e',
    coverBg: '#2a4a25',
    coverText: '#f0fdf4',
    spineBg: 'linear-gradient(90deg, #1b3018 0%, #2a4a25 45%, #122110 100%)',
    spineText: '#f0fdf4',
    accentColor: '#86efac',
    tag: 'SYLLABUS 28',
    subtitle: 'Observability & cluster health',
    type: 'matcha',
  },
  {
    // 29: Copper Oxide Verdigris
    bg: '#0c1a1c',
    coverBg: '#184245',
    coverText: '#ecfeff',
    spineBg: 'linear-gradient(90deg, #0e2a2c 0%, #184245 45%, #0a1b1d 100%)',
    spineText: '#ecfeff',
    accentColor: '#2dd4bf',
    tag: 'REGISTER 29',
    subtitle: 'Dynamic shaders & WebGL graphics',
    type: 'verdigris',
  },
  {
    // 30: Pure Noir Velvet
    bg: '#080808',
    coverBg: '#101010',
    coverText: '#ffffff',
    spineBg: 'linear-gradient(90deg, #070707 0%, #161616 45%, #050505 100%)',
    spineText: '#ffffff',
    accentColor: '#ffffff',
    tag: 'OPUS 30',
    subtitle: 'Zero-latency core primitives',
    type: 'noir',
  },
];

// Procedurally generates a unique, harmonious luxury book theme for any arbitrary index
const generateProceduralTheme = (index) => {
  // Golden ratio angle (~137.508 degrees) distributes hues maximally apart across the color spectrum
  const hue = Math.round((index * 137.5077) % 360);
  const saturation = 45 + (index % 5) * 4; // 45% - 61%
  const lightness = 26 + (index % 4) * 3;  // 26% - 35%

  const coverBg = `hsl(${hue}, ${saturation}%, ${lightness}%)`;
  const darkerSpine = `hsl(${hue}, ${saturation + 10}%, ${Math.max(12, lightness - 10)}%)`;
  const lighterSpine = `hsl(${hue}, ${Math.max(20, saturation - 5)}%, ${lightness + 8}%)`;
  const accentHue = (hue + 45) % 360;
  const accentColor = `hsl(${accentHue}, 85%, 60%)`;

  return {
    bg: `hsl(${hue}, 25%, 8%)`,
    coverBg,
    coverText: '#ffffff',
    spineBg: `linear-gradient(90deg, ${darkerSpine} 0%, ${lighterSpine} 45%, ${darkerSpine} 100%)`,
    spineText: '#ffffff',
    accentColor,
    tag: `EDITION ${String(index + 1).padStart(2, '0')}`,
    subtitle: 'Autonomous Systems & Applied Code',
    type: 'procedural-luxury'
  };
};

// Permanent, immutable registry ensuring once a theme is assigned to a book, it never changes
const projectThemeRegistry = new Map();

export const getProjectTheme = (project, masterList = []) => {
  if (!project) return BOOK_THEMES[0];

  // 1. Direct custom theme defined on project in config.js
  if (project.theme && typeof project.theme === 'object') {
    return project.theme;
  }
  const customColor = project.coverBg || project.cover_bg || project.color || project.theme_color;
  if (customColor && typeof customColor === 'string') {
    return {
      bg: '#111111',
      coverBg: customColor,
      coverText: project.coverText || '#ffffff',
      spineBg: `linear-gradient(90deg, rgba(0,0,0,0.35) 0%, ${customColor} 45%, rgba(0,0,0,0.45) 100%)`,
      spineText: project.spineText || '#ffffff',
      accentColor: project.accentColor || '#e63946',
      tag: 'CUSTOM',
      subtitle: project.type || 'Custom Edition',
      type: 'custom'
    };
  }

  // 2. Stable unique key for the project
  const key = project.id ? String(project.id) : (project.title ? String(project.title) : 'unknown');

  if (projectThemeRegistry.has(key)) {
    return projectThemeRegistry.get(key);
  }

  // 3. Find permanent slot in master config list
  let masterIndex = -1;
  if (Array.isArray(masterList)) {
    masterIndex = masterList.findIndex(
      (p) => (p.id && p.id === project.id) || (p.title && p.title === project.title)
    );
  }

  // If not found in master list (e.g. dynamically injected project), allocate next available slot
  if (masterIndex === -1) {
    masterIndex = projectThemeRegistry.size;
  }

  const theme = masterIndex < BOOK_THEMES.length
    ? BOOK_THEMES[masterIndex]
    : generateProceduralTheme(masterIndex);

  projectThemeRegistry.set(key, theme);
  return theme;
};

// Pre-bind all projects from master config immediately so their themes are fixed
if (portfolioConfig && Array.isArray(portfolioConfig.projects)) {
  portfolioConfig.projects.forEach((proj, i) => {
    const key = proj.id ? String(proj.id) : (proj.title ? String(proj.title) : String(i));
    if (!projectThemeRegistry.has(key)) {
      const theme = i < BOOK_THEMES.length ? BOOK_THEMES[i] : generateProceduralTheme(i);
      projectThemeRegistry.set(key, theme);
    }
  });
}

// Graceful Corner Brackets & Filigree Headband for Spine Head (Top side corners)
const SpineHeadOrnament = () => (
  <div className="bk-spine-head-capsule">
    <svg className="bk-spine-corner-svg" width="36" height="30" viewBox="0 0 36 30" fill="none">
      {/* Top outer rule framing the top-left and top-right side corners */}
      <path
        d="M 2 16 L 2 5 A 3 3 0 0 1 5 2 L 31 2 A 3 3 0 0 1 34 5 L 34 16"
        stroke="currentColor"
        strokeWidth="1.2"
        opacity="0.75"
      />
      {/* Inner fine accent rule */}
      <line x1="5" y1="6" x2="31" y2="6" stroke="currentColor" strokeWidth="0.75" opacity="0.45" />

      {/* Graceful central crown flourish: sweeping wings and focal diamond */}
      <path
        d="M 7 17 C 11 17 14 12 18 12 C 22 12 25 17 29 17"
        stroke="currentColor"
        strokeWidth="1.1"
        strokeLinecap="round"
        opacity="0.85"
      />
      <path
        d="M 10 21 C 14 21 16 16 18 16 C 20 16 22 21 26 21"
        stroke="currentColor"
        strokeWidth="0.8"
        strokeLinecap="round"
        opacity="0.5"
      />

      {/* Central diamond jewel and accent beads */}
      <polygon points="18,8.5 20.5,12 18,15.5 15.5,12" fill="currentColor" opacity="0.85" />
      <circle cx="8" cy="17" r="1.2" fill="currentColor" opacity="0.6" />
      <circle cx="28" cy="17" r="1.2" fill="currentColor" opacity="0.6" />
      <line x1="4" y1="26" x2="32" y2="26" stroke="currentColor" strokeWidth="0.6" opacity="0.3" />
    </svg>
  </div>
);

// Graceful Corner Brackets & Framed Cartouche for Spine Tail (Bottom side corners)
const SpineTailOrnament = ({ emblemNum }) => (
  <div className="bk-spine-tail-capsule">
    <svg className="bk-spine-corner-svg" width="36" height="54" viewBox="0 0 36 54" fill="none">
      {/* Upper delicate transition rule */}
      <line x1="4" y1="4" x2="32" y2="4" stroke="currentColor" strokeWidth="0.6" opacity="0.3" />

      {/* Graceful balancing flourish */}
      <path
        d="M 7 11 C 11 11 14 16 18 16 C 22 16 25 11 29 11"
        stroke="currentColor"
        strokeWidth="1.1"
        strokeLinecap="round"
        opacity="0.85"
      />
      <polygon points="18,18 20.5,15 18,12 15.5,15" fill="currentColor" opacity="0.85" />
      <circle cx="8" cy="11" r="1.2" fill="currentColor" opacity="0.6" />
      <circle cx="28" cy="11" r="1.2" fill="currentColor" opacity="0.6" />

      {/* Delicate divider rule above index circle */}
      <line x1="6" y1="22" x2="30" y2="22" stroke="currentColor" strokeWidth="0.8" opacity="0.4" />

      {/* Circular framed cartouche for the volume number */}
      <circle cx="18" cy="34" r="10.5" stroke="currentColor" strokeWidth="1.1" opacity="0.85" />
      <circle cx="18" cy="34" r="12.5" stroke="currentColor" strokeWidth="0.6" strokeDasharray="1.5 1.5" opacity="0.45" />

      {/* Bottom outer rule framing the bottom-left and bottom-right side corners */}
      <path
        d="M 2 38 L 2 49 A 3 3 0 0 0 5 52 L 31 52 A 3 3 0 0 0 34 49 L 34 38"
        stroke="currentColor"
        strokeWidth="1.2"
        opacity="0.75"
      />
      {/* Inner fine accent rule */}
      <line x1="5" y1="48" x2="31" y2="48" stroke="currentColor" strokeWidth="0.75" opacity="0.45" />
    </svg>

    {/* Volume Number centered right in the cartouche */}
    <span className="bk-spine-cartouche-num">{emblemNum}</span>
  </div>
);

// Formats rich editorial paragraphs and clean bullet points for the right page of the open book
const formatProjectDescription = (text) => {
  if (!text) return null;
  const blocks = text.split('\n\n').filter(Boolean);
  return (
    <>
      {blocks.slice(0, 3).map((block, bIdx) => {
        if (block.includes('•') || block.startsWith('-')) {
          const items = block.split('\n').filter((l) => l.trim().startsWith('•') || l.trim().startsWith('-'));
          return (
            <ul key={bIdx} className="openbook-bullet-list">
              {items.slice(0, 4).map((it, iIdx) => (
                <li key={iIdx}>{it.replace(/^[•\-]\s*/, '')}</li>
              ))}
            </ul>
          );
        }
        return (
          <p key={bIdx} className="openbook-para">
            {bIdx === 0 && <span className="openbook-dropcap">{block.charAt(0)}</span>}
            {bIdx === 0 ? block.slice(1) : block}
          </p>
        );
      })}
    </>
  );
};

// Formats clean city/place names for spine & cover (e.g. "Spiti", "Meghalaya", "Kashmir")
export const getTripCityName = (proj) => {
  if (!proj) return '';
  if (proj.city && typeof proj.city === 'string' && proj.city.trim()) return proj.city.trim();
  if (proj.cityName && typeof proj.cityName === 'string' && proj.cityName.trim()) return proj.cityName.trim();
  const title = (proj.title || '').trim();
  const lower = title.toLowerCase();

  if (lower.includes('spiti')) return 'Spiti';
  if (lower.includes('meghalaya') || lower.includes('cherrapunji')) return 'Meghalaya';
  if (lower.includes('kashmir') || lower.includes('sonamarg')) return 'Kashmir';
  if (lower.includes('ladakh') || lower.includes('nubra') || lower.includes('pangong')) return 'Ladakh';
  if (lower.includes('zanskar') || lower.includes('chadar')) return 'Zanskar';
  if (lower.includes('jaisalmer') || lower.includes('rajasthan')) return 'Jaisalmer';
  if (lower.includes('kerala') || lower.includes('alleppey')) return 'Kerala';
  if (lower.includes('goa')) return 'Goa';
  if (lower.includes('rishikesh')) return 'Rishikesh';
  if (lower.includes('varanasi') || lower.includes('kashi')) return 'Varanasi';

  if (proj.destination) {
    return proj.destination.split(',')[0].split('&')[0].split('to')[0].trim();
  }
  return title.split(' ')[0] || 'Journey';
};

// Formats short project names for spine & cover (fallback)
const getShortProjectName = (title) => {
  if (!title) return '';
  const t = title.trim();
  const lower = t.toLowerCase();

  // 1. Comic Cafe / Photobooth -> Pico
  if (lower.includes('comic') || lower.includes('pico') || lower.includes('photobooth')) {
    return 'Pico';
  }
  // 2. Mechanical Elevator Clock -> MEL Clock
  if (lower.includes('mechanical') || lower.includes('elevator') || lower.includes('clock') || lower.includes('mel')) {
    return 'MEL Clock';
  }
  // 3. Text to Image
  if (lower.includes('text to image') || lower.includes('text-image')) {
    return 'Text To Image';
  }
  // 4. CIS-7
  if (lower.includes('cis-7') || lower.includes('cis7')) {
    return 'CIS-7';
  }
  // 5. SVG Snake
  if (lower.includes('snake')) {
    return 'SVG Snake';
  }
  // 6. E-Commerce / Product Store
  if (lower.includes('commerce') || lower.includes('product store') || lower.includes('store')) {
    return 'Product Store';
  }
  // 7. Space
  if (lower.includes('space')) {
    return 'Space';
  }
  // 8. Shotzi
  if (lower.includes('shotzi')) {
    return 'Shotzi';
  }
  // 9. Asciify
  if (lower.includes('asciify')) {
    return 'Asciify';
  }

  return t.replace(/\(.*?\)/g, '').trim();
};

// Professional Bauhaus / Modernist Geometric Art (Circles, Squares & Intersecting Lines)
const GeometricArtwork = ({ idx }) => {
  const variant = idx % 4;

  if (variant === 0) {
    // Composition 01: Intersecting Golden Square & Dual Circles with Caliper Scale
    return (
      <svg width="100%" height="156" viewBox="0 0 190 156" fill="none" stroke="currentColor" strokeWidth="1.2" opacity="0.85">
        {/* Horizontal & Vertical Crosshair Axis */}
        <line x1="8" y1="78" x2="182" y2="78" strokeWidth="0.8" strokeDasharray="3 3" opacity="0.45" />
        <line x1="95" y1="8" x2="95" y2="148" strokeWidth="0.8" strokeDasharray="3 3" opacity="0.45" />
        
        {/* Outer Square */}
        <rect x="47" y="30" width="96" height="96" rx="2" strokeWidth="1.3" opacity="0.9" />
        <rect x="63" y="46" width="64" height="64" rx="1.5" strokeWidth="0.8" strokeDasharray="4 3" opacity="0.5" />

        {/* Concentric Central Circles */}
        <circle cx="95" cy="78" r="54" strokeWidth="1.4" />
        <circle cx="95" cy="78" r="32" strokeWidth="1" opacity="0.8" />
        <circle cx="95" cy="78" r="14" strokeWidth="1" fill="currentColor" fillOpacity="0.14" />
        <circle cx="95" cy="78" r="3.5" fill="currentColor" opacity="0.75" />

        {/* Caliper ticks on outer square */}
        <path d="M 47 38 L 47 30 L 55 30" strokeWidth="1.2" />
        <path d="M 143 38 L 143 30 L 135 30" strokeWidth="1.2" />
        <path d="M 47 118 L 47 126 L 55 126" strokeWidth="1.2" />
        <path d="M 143 118 L 143 126 L 135 126" strokeWidth="1.2" />

        {/* Technical bottom measurement rule */}
        <line x1="47" y1="138" x2="143" y2="138" strokeWidth="0.8" opacity="0.5" />
        <line x1="47" y1="135" x2="47" y2="141" strokeWidth="0.8" opacity="0.5" />
        <line x1="95" y1="135" x2="95" y2="141" strokeWidth="0.8" opacity="0.5" />
        <line x1="143" y1="135" x2="143" y2="141" strokeWidth="0.8" opacity="0.5" />
      </svg>
    );
  }

  if (variant === 1) {
    // Composition 02: Orbitals & 45-degree Diamond Square with Satellite Nodes
    return (
      <svg width="100%" height="156" viewBox="0 0 190 156" fill="none" stroke="currentColor" strokeWidth="1.2" opacity="0.85">
        {/* Coordinate Grid */}
        <line x1="12" y1="78" x2="178" y2="78" strokeWidth="0.8" opacity="0.4" />
        <line x1="95" y1="12" x2="95" y2="144" strokeWidth="0.8" opacity="0.4" />

        {/* Outer Orbit & Concentric Circles */}
        <circle cx="95" cy="78" r="62" strokeWidth="1" strokeDasharray="5 4" opacity="0.55" />
        <circle cx="95" cy="78" r="44" strokeWidth="1.4" />
        <circle cx="95" cy="78" r="24" strokeWidth="1.1" opacity="0.8" />
        <circle cx="95" cy="78" r="10" strokeWidth="1" fill="currentColor" fillOpacity="0.2" />

        {/* Rotated Diamond Square */}
        <rect x="58" y="41" width="74" height="74" rx="2" strokeWidth="1.3" transform="rotate(45 95 78)" opacity="0.9" />
        
        {/* Cardinal Satellite Nodes */}
        <circle cx="95" cy="25" r="3" fill="currentColor" />
        <circle cx="95" cy="131" r="3" fill="currentColor" />
        <circle cx="42" cy="78" r="3" fill="currentColor" />
        <circle cx="148" cy="78" r="3" fill="currentColor" />

        {/* Corner Precision Marks */}
        <path d="M26 26 L34 26 M30 22 L30 30" strokeWidth="0.9" opacity="0.5" />
        <path d="M156 26 L164 26 M160 22 L160 30" strokeWidth="0.9" opacity="0.5" />
        <path d="M26 130 L34 130 M30 126 L30 134" strokeWidth="0.9" opacity="0.5" />
        <path d="M156 130 L164 130 M160 126 L160 134" strokeWidth="0.9" opacity="0.5" />
      </svg>
    );
  }

  if (variant === 2) {
    // Composition 03: Constructivist Dual Overlap (Offset Squares & Intersecting Circles)
    return (
      <svg width="100%" height="156" viewBox="0 0 190 156" fill="none" stroke="currentColor" strokeWidth="1.2" opacity="0.85">
        {/* Horizontal Scanlines */}
        <line x1="10" y1="26" x2="180" y2="26" strokeWidth="0.7" opacity="0.3" />
        <line x1="10" y1="78" x2="180" y2="78" strokeWidth="0.9" opacity="0.5" />
        <line x1="10" y1="130" x2="180" y2="130" strokeWidth="0.7" opacity="0.3" />

        {/* Primary and Offset Projection Squares */}
        <rect x="36" y="34" width="86" height="86" rx="2" strokeWidth="1.4" opacity="0.9" />
        <rect x="68" y="48" width="86" height="86" rx="2" strokeWidth="1" strokeDasharray="3 3" opacity="0.6" />

        {/* Tangent Dual Circles */}
        <circle cx="79" cy="77" r="40" strokeWidth="1.3" opacity="0.95" />
        <circle cx="111" cy="91" r="24" strokeWidth="1.1" fill="currentColor" fillOpacity="0.14" />
        <circle cx="79" cy="77" r="4" fill="currentColor" opacity="0.6" />

        {/* Vertical Scale Caliper on Left */}
        <line x1="22" y1="34" x2="22" y2="120" strokeWidth="0.8" opacity="0.55" />
        <line x1="18" y1="34" x2="26" y2="34" strokeWidth="0.8" opacity="0.55" />
        <line x1="18" y1="77" x2="26" y2="77" strokeWidth="0.8" opacity="0.55" />
        <line x1="18" y1="120" x2="26" y2="120" strokeWidth="0.8" opacity="0.55" />
      </svg>
    );
  }

  // Composition 04: Modernist Quad-Circle Frame & Geometric Sphere
  return (
    <svg width="100%" height="156" viewBox="0 0 190 156" fill="none" stroke="currentColor" strokeWidth="1.2" opacity="0.85">
      {/* Outer Border Frame */}
      <rect x="28" y="18" width="134" height="120" rx="3" strokeWidth="1.1" opacity="0.7" />
      
      {/* Center Spherical Circle */}
      <circle cx="95" cy="78" r="48" strokeWidth="1.4" />
      <circle cx="95" cy="78" r="24" strokeWidth="1" fill="currentColor" fillOpacity="0.16" />

      {/* Internal Grid Lines */}
      <line x1="28" y1="78" x2="162" y2="78" strokeWidth="0.8" opacity="0.5" />
      <line x1="95" y1="18" x2="95" y2="138" strokeWidth="0.8" opacity="0.5" />

      {/* Inset Diamond Guide */}
      <rect x="67" y="50" width="56" height="56" rx="1" strokeWidth="0.9" strokeDasharray="3 3" opacity="0.55" />

      {/* 4 Corner Sub-circles with center dots */}
      <circle cx="48" cy="38" r="9" strokeWidth="0.9" opacity="0.75" />
      <circle cx="48" cy="38" r="2" fill="currentColor" opacity="0.8" />
      <circle cx="142" cy="38" r="9" strokeWidth="0.9" opacity="0.75" />
      <circle cx="142" cy="38" r="2" fill="currentColor" opacity="0.8" />
      <circle cx="48" cy="118" r="9" strokeWidth="0.9" opacity="0.75" />
      <circle cx="48" cy="118" r="2" fill="currentColor" opacity="0.8" />
      <circle cx="142" cy="118" r="9" strokeWidth="0.9" opacity="0.75" />
      <circle cx="142" cy="118" r="2" fill="currentColor" opacity="0.8" />
    </svg>
  );
};

// Formats front cover big title with high-impact Swiss typographic breaks
const formatBigTitle = (title) => {
  if (!title) return null;
  const clean = title.replace(/\(.*?\)/g, '').trim();
  const words = clean.split(' ').filter(Boolean);

  if (words.length === 1) {
    return <span className="hero-word-single">{words[0]}</span>;
  }
  if (words.length === 2) {
    return (
      <>
        <span className="hero-word-line">{words[0]}</span>
        <span className="hero-word-line">{words[1]}</span>
      </>
    );
  }
  // 3 or more words
  const midpoint = Math.ceil(words.length / 2);
  const line1 = words.slice(0, midpoint).join(' ');
  const line2 = words.slice(midpoint).join(' ');
  return (
    <>
      <span className="hero-word-line">{line1}</span>
      <span className="hero-word-line">{line2}</span>
    </>
  );
};

const Bookshelf = ({ projects = [], filterKey = '' }) => {
  const navigate = useNavigate();
  const scrollRef = useRef(null);
  const isNavigatingRef = useRef(false);
  const touchStartXRef = useRef(0);
  const touchStartYRef = useRef(0);
  const [isDragging, setIsDragging] = useState(false);
  const [startX, setStartX] = useState(0);
  const [scrollLeftState, setScrollLeftState] = useState(0);

  // Active book index showing its 3D front cover on the shelf
  const [activeIdx, setActiveIdx] = useState(0);

  // Open book modal index (when clicked to open the 2-page spread)
  const [openBookIndex, setOpenBookIndex] = useState(null);

  // Reset active book and close spread when projects list changes
  useEffect(() => {
    setActiveIdx(0);
    setOpenBookIndex(null);
    if (scrollRef.current) {
      scrollRef.current.scrollTo({ left: 0, behavior: 'smooth' });
    }
  }, [projects]);

  // Keyboard navigation for open book modal (ESC closes)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (openBookIndex !== null) {
        if (e.key === 'Escape') {
          setOpenBookIndex(null);
        }
      } else {
        if (e.key === 'ArrowLeft') {
          handlePrevBook();
        } else if (e.key === 'ArrowRight') {
          handleNextBook();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [openBookIndex, projects.length]);

  // Mobile / desktop smooth arrow navigation (Infinite Cycling)
  const handlePrevBook = (e) => {
    e?.stopPropagation();
    isNavigatingRef.current = true;
    setActiveIdx((prev) => (prev > 0 ? prev - 1 : projects.length - 1));
    setTimeout(() => {
      isNavigatingRef.current = false;
    }, 450);
  };

  const handleNextBook = (e) => {
    e?.stopPropagation();
    isNavigatingRef.current = true;
    setActiveIdx((prev) => (prev < projects.length - 1 ? prev + 1 : 0));
    setTimeout(() => {
      isNavigatingRef.current = false;
    }, 450);
  };

  // Smoothly center active single book across devices
  useEffect(() => {
    if (!scrollRef.current) return;
    const container = scrollRef.current;

    if (window.innerWidth < 768) {
      // Mobile: Deterministic pitch (44px slot + 12px gap = 56px)
      const targetScroll = activeIdx * 56;
      container.scrollTo({
        left: targetScroll,
        behavior: 'smooth'
      });
    } else {
      // Tablet & Desktop: Gracefully center active book in view
      const activeElem = container.querySelector('.shelf-book-slot.is-active');
      if (activeElem) {
        const containerLeft = container.scrollLeft;
        const containerWidth = container.offsetWidth;
        const elemLeft = activeElem.offsetLeft;
        const elemWidth = activeElem.offsetWidth;
        const targetScroll = elemLeft - (containerWidth / 2) + (elemWidth / 2);
        container.scrollTo({
          left: Math.max(0, targetScroll),
          behavior: 'smooth'
        });
      }
    }
  }, [activeIdx]);

  // Keep center alignment on window resize
  useEffect(() => {
    const handleResize = () => {
      if (!scrollRef.current) return;
      if (window.innerWidth < 768) {
        scrollRef.current.scrollTo({
          left: activeIdx * 56,
          behavior: 'auto'
        });
      } else {
        const container = scrollRef.current;
        const activeElem = container.querySelector('.shelf-book-slot.is-active');
        if (activeElem) {
          const containerWidth = container.offsetWidth;
          const targetScroll = activeElem.offsetLeft - (containerWidth / 2) + (activeElem.offsetWidth / 2);
          container.scrollTo({
            left: Math.max(0, targetScroll),
            behavior: 'auto'
          });
        }
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [activeIdx]);

  if (!projects || projects.length === 0) {
    return null;
  }

  const selectedProj = openBookIndex !== null && projects[openBookIndex] ? projects[openBookIndex] : null;
  const selectedTheme = selectedProj ? getProjectTheme(selectedProj) : null;

  // Trim description for Page 2 of open book
  const getTrimmedDesc = (desc) => {
    if (!desc) return '';
    const firstPara = desc.split('\n\n')[0] || desc;
    if (firstPara.length > 280) {
      return firstPara.slice(0, 275) + '...';
    }
    return firstPara;
  };

  const handleBookClick = (idx) => {
    const proj = projects[idx];
    const targetLink = proj?.code || proj?.id || `trip-${idx + 1}`;
    if (activeIdx !== idx) {
      setActiveIdx(idx);
    } else {
      // Clicking the active book navigates to its unique detailed trip page!
      navigate(`/trip/${encodeURIComponent(targetLink)}`);
    }
  };

  // Drag-to-scroll support for desktop and mobile touch
  const handleTouchStart = (e) => {
    if (!e.touches || e.touches.length === 0) return;
    touchStartXRef.current = e.touches[0].clientX;
    touchStartYRef.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e) => {
    if (!e.changedTouches || e.changedTouches.length === 0) return;
    const diffX = e.changedTouches[0].clientX - touchStartXRef.current;
    const diffY = e.changedTouches[0].clientY - touchStartYRef.current;
    if (Math.abs(diffX) > 40 && Math.abs(diffX) > Math.abs(diffY)) {
      if (diffX < 0) {
        handleNextBook();
      } else {
        handlePrevBook();
      }
    }
  };

  const handleMouseDown = (e) => {
    if (!scrollRef.current) return;
    setIsDragging(true);
    setStartX(e.pageX - scrollRef.current.offsetLeft);
    setScrollLeftState(scrollRef.current.scrollLeft);
  };

  const handleMouseMove = (e) => {
    if (!isDragging || !scrollRef.current) return;
    e.preventDefault();
    const x = e.pageX - scrollRef.current.offsetLeft;
    const walk = (x - startX) * 1.5;
    scrollRef.current.scrollLeft = scrollLeftState - walk;
  };

  const handleMouseUp = () => setIsDragging(false);
  const handleMouseLeave = () => setIsDragging(false);

  return (
    <div className="bookshelf-wrapper">
      {/* ── The Shelf Aisle ───────────────────────────────────── */}
      <div className="bookshelf-aisle">
        {/* Sleek Sandstone Explorer Navigation Discs */}
        <button
          type="button"
          className="shelf-nav-arrow shelf-nav-left"
          onClick={handlePrevBook}
          aria-label="Previous book"
          title="Previous Expedition (Left Arrow)"
        >
          <ChevronLeft size={22} strokeWidth={2.6} />
        </button>

        <button
          type="button"
          className="shelf-nav-arrow shelf-nav-right"
          onClick={handleNextBook}
          aria-label="Next book"
          title="Next Expedition (Right Arrow)"
        >
          <ChevronRight size={22} strokeWidth={2.6} />
        </button>

        <div
          className={`bookshelf-scroll-container ${isDragging ? 'is-dragging' : ''}`}
          ref={scrollRef}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseLeave}
        >
          <div className="bookshelf-track" key={filterKey || projects.map((p, idx) => p.code || p.id || idx).join('-')}>
            {projects.map((proj, idx) => {
              const theme = getProjectTheme(proj);
              const isActive = activeIdx === idx;
              const emblemNum = String(idx + 1).padStart(2, '0');
              const cityName = getTripCityName(proj);
              const routeStart = typeof proj.route === 'string'
                ? proj.route.split(/→|➔|->/)[0]?.trim()
                : '';
              const startLocation = proj.startingLocation || proj.origin || routeStart || 'Starting point';
              const destination = proj.destination || cityName;
              const duration = proj.duration ||
                (proj.totalDays || proj.durationDays
                  ? `${proj.totalDays || proj.durationDays} days`
                  : 'Dates flexible');
              const crewCount = Number(proj.memberCount) ||
                (Array.isArray(proj.members) ? proj.members.length : 0);
              const tripDates = proj.dates || [proj.startDate, proj.endDate].filter(Boolean).join(' – ') || 'Dates to be confirmed';

              return (
                <div
                  key={`${proj.code || proj.id || 'trip'}-${idx}`}
                  className={`shelf-book-slot book-drop-in ${isActive ? 'is-active' : ''}`}
                  style={{ animationDelay: `${idx * 40}ms` }}
                  onClick={() => handleBookClick(idx)}
                  onDoubleClick={() => {
                    const targetLink = proj.code || proj.id || `trip-${idx + 1}`;
                    navigate(`/trip/${encodeURIComponent(targetLink)}`);
                  }}
                  title={isActive ? `Click to open details for ${cityName}` : `Click to view ${cityName}`}
                >
                  {/* 3D Physical Rotating Book Box */}
                  <div className="shelf-book-3d">
                    {/* 1. FRONT COVER FACE (Minimalist Luxury Travel Monograph) */}
                    <div
                      className="bk-face-cover"
                      style={{
                        background: theme.coverBg,
                        color: theme.coverText || theme.textColor,
                        cursor: isActive ? 'pointer' : 'default',
                      }}
                      onClick={(e) => {
                        if (isActive) {
                          e.stopPropagation();
                          const targetLink = proj.code || proj.id || `trip-${idx + 1}`;
                          navigate(`/trip/${encodeURIComponent(targetLink)}`);
                        }
                      }}
                    >
                      <div className="bk-cover-hinge" />

                      {/* Stretched Precision Corner Brackets */}
                      <div className="bk-cover-corner-brackets">
                        <span className="corner-bracket corner-tl" />
                        <span className="corner-bracket corner-tr" />
                        <span className="corner-bracket corner-bl" />
                        <span className="corner-bracket corner-br" />
                      </div>

                      {/* Main Clean City Name Typography at the Top */}
                      <div className="bk-cover-hero-title">
                        <span
                          className="hero-word-single"
                          style={
                            !cityName.trim().includes(' ')
                              ? {
                                  whiteSpace: 'nowrap',
                                  wordBreak: 'normal',
                                  ...(cityName.trim().length > 6
                                    ? { fontSize: `${Math.max(13, Math.floor(200 / cityName.trim().length))}px` }
                                    : {}),
                                }
                              : { wordBreak: 'normal' }
                          }
                        >
                          {cityName}
                        </span>
                      </div>

                      {/* Retro Technical Accent Lines */}
                      <div className="bk-cover-retro-lines">
                        <span className="retro-line-main" />
                        <span className="retro-line-sub" />
                      </div>

                      {/* Trip-specific route and travel details instead of a generic destination photo */}
                      <div className="bk-cover-trip-brief">
                        <div className="bk-trip-brief-heading">
                          <span>EXPEDITION ROUTE</span>
                          <Route size={13} strokeWidth={2.2} />
                        </div>

                        <div className="bk-trip-route-stop">
                          <span className="bk-trip-route-pin"><MapPin size={11} /></span>
                          <div>
                            <span className="bk-trip-route-label">FROM</span>
                            <strong>{startLocation}</strong>
                          </div>
                        </div>
                        <div className="bk-trip-route-connector" aria-hidden="true" />
                        <div className="bk-trip-route-stop">
                          <span className="bk-trip-route-pin is-destination"><MapPin size={11} /></span>
                          <div>
                            <span className="bk-trip-route-label">DESTINATION</span>
                            <strong>{destination}</strong>
                          </div>
                        </div>

                        <div className="bk-trip-brief-stats">
                          <div>
                            <CalendarDays size={12} />
                            <span>{duration}</span>
                          </div>
                          <div>
                            <Users size={12} />
                            <span>{crewCount ? `${crewCount} ${crewCount === 1 ? 'traveler' : 'travelers'}` : 'Crew forming'}</span>
                          </div>
                        </div>
                        <div className="bk-trip-brief-dates">
                          <ArrowRight size={10} />
                          <span>{tripDates}</span>
                        </div>
                      </div>

                      {/* Footer: Creator Name (Clean Luxury Explorer Monograph) */}
                      <div className="bk-cover-footer">
                        <div className="bk-cover-creator-block">
                          <span className="bk-cover-creator-label">Created by</span>
                          <span
                            className="bk-cover-creator-name"
                            style={{ color: theme.accentColor || '#C1121F' }}
                          >
                            {proj.createdBy && proj.createdBy !== 'Expedition Host'
                              ? proj.createdBy
                              : proj.hostName || proj.host || proj.author || 'Trip Creator'}
                          </span>
                        </div>

                        <div className="bk-cover-seal">
                          <span className="bk-seal-star">✦</span>
                        </div>
                      </div>
                    </div>

                    {/* 2. SPINE FACE (Same clean city name vertically aligned with no truncation) */}
                    <div
                      className="bk-face-spine"
                      style={{
                        background: theme.spineBg,
                        color: theme.spineText || theme.textColor,
                      }}
                    >
                      {/* Top Side Corners: Graceful Headband & Corner Brackets */}
                      <SpineHeadOrnament />

                      {/* Right-Facing Vertical City Name (Exact match to front cover) */}
                      <div className="bk-spine-title-vertical">
                        {cityName}
                      </div>

                      {/* Bottom Side Corners: Graceful Cartouche & Corner Brackets */}
                      <SpineTailOrnament emblemNum={emblemNum} />
                    </div>
                  </div>

                  {/* Contact drop shadow onto shelf ledge */}
                  <div className="bk-shelf-shadow" />
                </div>
              );
            })}
          </div>
        </div>

        {/* ── Shelf Ledge Beneath ─────────────────────────────── */}
        <div className="bookshelf-ledge">
          <div className="bookshelf-ledge-surface" />
          <div className="bookshelf-ledge-front" />
        </div>
      </div>

      {/* ========================================================
          TWO-PAGE OPEN BOOK MODAL (EXACT REALISTIC BOOK SPREAD)
          Left Page: Big Image Plate + Graceful Live & Repo Links
          Right Page: Formatted Description (Top) + Tech Stack (Bottom)
          Corners & Accents: Matched to Book's Outside Theme Color
          ======================================================== */}
      {selectedProj && selectedTheme && (
        <div
          className="openbook-overlay"
          onClick={() => setOpenBookIndex(null)}
        >
          {/* Main Book Object (Realistic Hardcover Spread) */}
          <div
            className="openbook-frame"
            style={{
              '--book-accent': selectedTheme.accentColor || '#e63946',
              '--book-cover-bg': selectedTheme.coverBg || '#1c1b1a',
              '--book-spine-bg': selectedTheme.bg || '#111111',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* The Realistic 2-Page Hardcover Book */}
            <div className="openbook-hardcover">
              {/* Outer Book Casing (Hardcover board visible around paper edges) */}
              <div className="openbook-casing" style={{ background: selectedTheme.coverBg }} />

              {/* Floating Close Button pinned to the book corner */}
              <button
                type="button"
                className="openbook-corner-close-btn"
                onClick={() => setOpenBookIndex(null)}
                title="Close book (ESC)"
                aria-label="Close book"
              >
                <X size={18} />
              </button>

              {/* Silk Bookmark Ribbon in Matching Theme Accent Color */}
              <div
                className="openbook-ribbon"
                style={{
                  background: `linear-gradient(180deg, ${selectedTheme.accentColor || '#e63946'} 0%, ${selectedTheme.coverBg || '#a82215'} 100%)`
                }}
              />

              {/* Center Gutter Crease Shader */}
              <div className="openbook-gutter" />

              {/* The Two-Page Paper Spread */}
              <div className="openbook-spread">
                
                {/* ── PAGE 1 (LEFT PAGE): BIG IMAGE + GRACEFUL LINKS ──── */}
                <div className="openbook-page left-page">
                  {/* Matching Inside Top-Left Corner Bracket */}
                  <div className="page-corner-bracket corner-tl" style={{ borderColor: 'var(--book-accent)' }} />
                  <div className="page-corner-bracket corner-bl" style={{ borderColor: 'var(--book-accent)' }} />

                  {/* Top Folio Header */}
                  <div className="openbook-folio">
                    <span className="folio-chapter">EXPEDITION 0{openBookIndex + 1} // {(selectedProj.destination || 'JOURNAL LOG').toUpperCase()}</span>
                    <span className="folio-tag" style={{ color: 'var(--book-accent)', borderColor: 'var(--book-accent)' }}>
                      {selectedProj.badge || selectedProj.dates || (selectedProj.members ? `${selectedProj.members} Travelers` : '★ ACTIVE')}
                    </span>
                  </div>

                  <div className="page-content-wrapper">
                    {/* Big Project Image Plate */}
                    <div className="openbook-image-container">
                      {(selectedProj.image_url || selectedProj.screenshot_url || selectedProj.image) ? (
                        <img
                          src={selectedProj.image_url || selectedProj.screenshot_url || selectedProj.image}
                          alt={selectedProj.title}
                          className="openbook-big-img"
                        />
                      ) : (
                        <div className="openbook-no-img">
                          <Layers size={36} opacity={0.3} />
                          <span>Interactive Artifact</span>
                        </div>
                      )}
                      <div className="openbook-img-sheen" />
                    </div>

                    {/* Graceful Links Section directly on Left Page */}
                    <div className="openbook-graceful-links">
                      {selectedProj.live_url ? (
                        <a
                          href={selectedProj.live_url}
                          target="_blank"
                          rel="noreferrer"
                          className="openbook-graceful-btn btn-live"
                          style={{
                            '--btn-accent': selectedTheme.accentColor || '#e63946'
                          }}
                        >
                          <span>Live Journal</span>
                          <ArrowUpRight size={15} />
                        </a>
                      ) : (
                        <div
                          className="openbook-graceful-btn btn-live"
                          style={{
                            '--btn-accent': selectedTheme.accentColor || '#C1121F',
                            cursor: 'default'
                          }}
                        >
                          <BookOpen size={14} />
                          <span>{selectedProj.code ? `Trip Code: ${selectedProj.code}` : (selectedProj.dates || 'Expedition Verified')}</span>
                        </div>
                      )}

                      {selectedProj.github_url && (
                        <a
                          href={selectedProj.github_url}
                          target="_blank"
                          rel="noreferrer"
                          className="openbook-graceful-btn btn-repo"
                        >
                          <svg viewBox="0 0 24 24" fill="currentColor" width="15" height="15">
                            <path d="M12 .5C5.73.5.75 5.48.75 11.75c0 4.9 3.18 9.06 7.6 10.53.56.1.77-.24.77-.54v-1.9c-3.09.67-3.74-1.49-3.74-1.49-.5-1.28-1.22-1.62-1.22-1.62-1-.68.07-.67.07-.67 1.1.08 1.68 1.13 1.68 1.13.98 1.67 2.57 1.19 3.2.91.1-.71.38-1.2.7-1.47-2.47-.28-5.07-1.23-5.07-5.5 0-1.22.43-2.21 1.13-2.99-.11-.28-.49-1.41.11-2.93 0 0 .92-.29 3.02 1.14.88-.24 1.82-.36 2.76-.36s1.88.12 2.76.36c2.1-1.43 3.02-1.14 3.02-1.14.6 1.52.22 2.65.11 2.93.7.78 1.13 1.77 1.13 2.99 0 4.28-2.61 5.22-5.09 5.49.39.33.73.98.73 1.98v2.94c0 .3.2.65.78.54 4.41-1.47 7.59-5.63 7.59-10.53C23.25 5.48 18.27.5 12 .5z" />
                          </svg>
                          <span>Repository</span>
                        </a>
                      )}
                    </div>
                  </div>

                  {/* Left Page Number at bottom */}
                  <div className="openbook-page-num num-left" style={{ color: 'var(--book-accent)' }}>
                    {openBookIndex * 2 + 1}
                  </div>
                </div>

                {/* ── PAGE 2 (RIGHT PAGE): FORMATTED DESCRIPTION (TOP) + TECH STACK (BOTTOM) ──── */}
                <div className="openbook-page right-page">
                  {/* Matching Inside Top-Right Corner Bracket */}
                  <div className="page-corner-bracket corner-tr" style={{ borderColor: 'var(--book-accent)' }} />
                  <div className="page-corner-bracket corner-br" style={{ borderColor: 'var(--book-accent)' }} />

                  {/* Top Folio Header */}
                  <div className="openbook-folio">
                    <span className="folio-chapter">EXPEDITION JOURNAL & NOTES</span>
                    <span className="folio-tag">{selectedProj.dates || selectedProj.destination || "DOCUMENTED"}</span>
                  </div>

                  <div className="page-content-wrapper right-wrapper">
                    {/* Top: Well-formatted Project Description */}
                    <div className="openbook-desc-section">
                      <h2 className="openbook-title">{selectedProj.title}</h2>
                      
                      <div className="openbook-desc-body">
                        {formatProjectDescription(selectedProj.description || selectedProj.long_description || `${selectedProj.title} — An unforgettable expedition through ${selectedProj.destination || 'majestic landscapes'}. Documenting mountain passes, shared campfire moments, and verified road highlights.`)}
                      </div>
                    </div>

                    {/* Bottom: Tech Stack */}
                    <div className="openbook-tech-section">
                      <div className="openbook-tech-heading">
                        <Layers size={13} style={{ color: 'var(--book-accent)' }} />
                        <span>Expedition Highlights & Waypoints</span>
                      </div>
                      <div className="openbook-tech-tags">
                        {(selectedProj.tech || selectedProj.tags || [selectedProj.destination, selectedProj.dates, selectedProj.code ? `Trip ID: ${selectedProj.code}` : (selectedProj.rating ? `Rating: ${selectedProj.rating} ★` : (selectedProj.members ? `${selectedProj.members} Explorers` : 'Verified Journey'))].filter(Boolean)).map((t, i) => (
                          <span
                            key={i}
                            className="openbook-tech-pill"
                            style={{
                              '--pill-accent': selectedTheme.accentColor || '#e63946'
                            }}
                          >
                            {t}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Right Page Number at bottom */}
                  <div className="openbook-page-num num-right" style={{ color: 'var(--book-accent)' }}>
                    {openBookIndex * 2 + 2}
                  </div>
                </div>

              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Bookshelf;