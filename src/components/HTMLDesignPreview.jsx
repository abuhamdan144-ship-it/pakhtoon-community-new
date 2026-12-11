import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import AnimatedCounter from './AnimatedCounter';
import opcLogo from '../assets/images/pukhtoon_community_logo_1785867933974.jpg';
import HeroLegendsCoverflow from './HeroLegendsCoverflow';
import { defaultHeroLegends } from '../data/heroLegends';
import { collections } from '../firebase/collections';
import { onSnapshot, query, where } from 'firebase/firestore';
import {
  CalendarDays,
  Camera,
  CreditCard,
  GraduationCap,
  HeartHandshake,
  Landmark,
  Mail,
  Menu,
  MessageCircle,
  Plane,
  Scale,
  ShieldCheck,
  Siren,
  Smartphone,
  Sprout,
  Users,
  Vote,
  X,
} from 'lucide-react';

const cabinetPositionRank = (position = '') => {
  const value = String(position).toLowerCase();
  const ranks = [
    ['president', 1],
    ['vice president', 2],
    ['general secretary', 3],
    ['secretary', 4],
    ['joint secretary', 5],
    ['treasurer', 6],
    ['finance', 7],
    ['media', 8],
    ['organizing', 9],
    ['member', 50],
  ];
  return ranks.find(([label]) => value.includes(label))?.[1] ?? 25;
};

const OPC_PAGES = {
  '/': 'home', '/about': 'about', '/join': 'join', '/leadership': 'leadership',
  '/elections': 'elections', '/services': 'services', '/news': 'news', '/contact': 'contact',
};
const OPC_PAGE_META = {
  about: ['About OPC', 'Built to serve, built to last.', 'Who we are and what we stand for.'],
  join: ['Membership', 'Your OPC Card — your identity.', 'Free registration for Pakhtoons residing in Oman.'],
  leadership: ['Leadership', 'Your elected cabinet.', 'Verified OPC leadership profiles.'],
  elections: ['Elections', 'Your vote shapes our leadership.', 'Community elections through this portal.'],
  services: ['Member Services', "We're here when it matters most.", 'Embassy help, welfare, incident and legal support.'],
  news: ['News & Events', 'Latest from OPC.', 'Community events and announcements.'],
  contact: ['Contact', 'Talk to the OPC team.', 'Reach OPC on WhatsApp or email — we reply as soon as we can.'],
};

export default function HTMLDesignPreview() {
  const location = useLocation();
  const navigate = useNavigate();
  const hashPage = { '#about':'about', '#cabinet':'leadership', '#news':'news', '#elections':'elections', '#welfare':'services', '#contact':'contact', '#join':'join' }[location.hash];
  const page = (location.pathname === '/' && hashPage) || OPC_PAGES[location.pathname] || 'home';
  const show = (...pages) => page === 'home' || pages.includes(page);
  const [scrolled, setScrolled] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [cardTransform, setCardTransform] = useState('rotate(-3deg)');
  const [cabinetMembers, setCabinetMembers] = useState([]);
  const [cabinetLoaded, setCabinetLoaded] = useState(false);
  const [publicEvents, setPublicEvents] = useState([]);
  const [heroLegends, setHeroLegends] = useState(defaultHeroLegends);

  const opcCardRef = useRef(null);
  const progressFillRef = useRef(null);
  // Scroll listener for header
  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 60);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    document.title = page === 'home'
      ? 'Oman Pakhtoon Community | OPC Official Portal'
      : `${OPC_PAGE_META[page][0]} | Oman Pakhtoon Community`;
  }, [page]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    setMobileNavOpen(false);
  }, [location.pathname]);

  // Scroll-reveal animations (respect reduced motion via CSS)
  useEffect(() => {
    const els = document.querySelectorAll('.opc-section-head, .opc-pillar-card, .opc-service-card, .opc-news-featured, .opc-news-item, .opc-election-card, .opc-card-layout, .opc-cabinet-president, .opc-stat-item');
    if (!('IntersectionObserver' in window)) { els.forEach((el) => el.classList.add('opc-revealed')); return undefined; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) { entry.target.classList.add('opc-revealed'); io.unobserve(entry.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    els.forEach((el, i) => { el.classList.add('opc-reveal'); el.style.transitionDelay = `${Math.min(i % 6, 5) * 70}ms`; io.observe(el); });
    return () => io.disconnect();
  }, [page, cabinetMembers.length, publicEvents.length]);

  // Load only the public-safe cabinet profile fields. Phone numbers and email addresses are never rendered on this page.
  useEffect(() => {
    const unsubscribe = onSnapshot(
      query(collections.cabinet),
      (snapshot) => {
        const profiles = snapshot.docs
          .map((cabinetDoc) => {
            const data = cabinetDoc.data();
            return {
              id: cabinetDoc.id,
              name: typeof data.name === 'string' ? data.name : '',
              position: typeof data.position === 'string' ? data.position : 'OPC Cabinet Member',
              photo: typeof data.photo === 'string' ? data.photo : '',
            };
          })
          .filter((profile) => profile.name);

        profiles.sort((a, b) => cabinetPositionRank(a.position) - cabinetPositionRank(b.position) || a.position.localeCompare(b.position) || a.name.localeCompare(b.name));
        setCabinetMembers(profiles);
        setCabinetLoaded(true);
      },
      () => {
        setCabinetMembers([]);
        setCabinetLoaded(true);
      },
    );

    return () => unsubscribe();
  }, []);

  // Published events are maintained by authorised administrators in the dashboard.
  useEffect(() => {
    const unsubscribe = onSnapshot(
      query(collections.events, where('status', '==', 'published')),
      (snapshot) => {
        const publishedEvents = snapshot.docs
          .map((eventDoc) => ({ id: eventDoc.id, ...eventDoc.data() }))
          .sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')));
        setPublicEvents(publishedEvents);
      },
      () => setPublicEvents([]),
    );

    return () => unsubscribe();
  }, []);

  // Published legends are managed by administrators; local defaults keep the hero visible before initialization.
  useEffect(() => {
    const unsubscribe = onSnapshot(
      query(collections.legends, where('status', '==', 'published')),
      (snapshot) => {
        const records = snapshot.docs.map((entry) => ({ id: entry.id, ...entry.data() })).sort((a, b) => Number(a.sortOrder || 0) - Number(b.sortOrder || 0));
        if (records.length) setHeroLegends(records);
        else setHeroLegends(defaultHeroLegends);
      },
      () => setHeroLegends(defaultHeroLegends),
    );
    return () => unsubscribe();
  }, []);

  // 3D Card Tilt handler
  const handleCardMouseMove = (e) => {
    if (!opcCardRef.current) return;
    const rect = opcCardRef.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = (e.clientX - cx) / (rect.width / 2);
    const dy = (e.clientY - cy) / (rect.height / 2);
    setCardTransform(`perspective(800px) rotateY(${dx * 10}deg) rotateX(${-dy * 8}deg) scale(1.03)`);
  };

  const handleCardMouseLeave = () => {
    setCardTransform('rotate(-3deg)');
  };

  // Multi-page navigation (legacy section ids map to real pages)
  const scrollTo = (id) => {
    setMobileNavOpen(false);
    const routes = { home: '/', about: '/about', cabinet: '/leadership', news: '/news', elections: '/elections', welfare: '/services', contact: '/contact', join: '/join', register: '/join', donate: '/contact' };
    navigate(routes[id] || '/');
  };
  const navLink = (to, label, key) => (
    <li key={key}><Link to={to} className={page === key ? 'opc-nav-active' : ''} aria-current={page === key ? 'page' : undefined}>{label}</Link></li>
  );

  return (
    <div className="opc-design-root">
      <style>{`
        .opc-design-root {
          --g-900: #0a2a1f;
          --g-800: #0f3d30;
          --g-700: #1b4d3e;
          --g-600: #2d6654;
          --g-400: #4a8c76;
          --g-200: #9dcfbf;
          --g-100: #e8f5f1;
          --gold:  #d4af37;
          --gold-l:#f0d060;
          --gold-d:#a88a1a;
          --cream: #f8f3e8;
          --white: #ffffff;
          --black: #0a0a0a;

          --radius-sm: 10px;
          --radius-md: 18px;
          --radius-lg: 28px;
          --ease: cubic-bezier(.22,.68,0,1.2);
          --ease-smooth: cubic-bezier(.25,.1,.25,1);
          --maxw: 1180px;

          font-family: -apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif;
          background: var(--g-900);
          color: var(--cream);
          -webkit-font-smoothing: antialiased;
          overflow-x: hidden;
          width: 100%;
          min-height: 100vh;
        }

        .opc-wrap {
          max-width: var(--maxw);
          margin: 0 auto;
          padding: 0 28px;
        }

        /* HEADER */
        .opc-header {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          z-index: 1000;
          transition: background .4s, backdrop-filter .4s, border-bottom .4s;
        }
        .opc-header.scrolled {
          background: rgba(10,42,31,.88);
          backdrop-filter: blur(20px) saturate(180%);
          border-bottom: 1px solid rgba(212,175,55,.15);
        }
        .opc-nav {
          display: flex;
          align-items: center;
          justify-content: space-between;
          height: 68px;
          max-width: var(--maxw);
          margin: 0 auto;
          padding: 0 28px;
        }
        .opc-nav-logo {
          display: flex;
          align-items: center;
          gap: 12px;
          cursor: pointer;
        }
        .opc-emblem {
          width: 42px;
          height: 42px;
          border-radius: 50%;
          background: #fff;
          border: 2px solid var(--gold);
          display: flex;
          align-items: center;
          justify-content: center;
          overflow: hidden;
          box-shadow: 0 0 20px rgba(212,175,55,.4);
          flex-shrink: 0;
        }
        .opc-emblem img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
        }
        .opc-brand-text .name {
          font-size: 16px;
          font-weight: 800;
          letter-spacing: -.3px;
          color: var(--white);
          line-height: 1;
        }
        .opc-brand-text .sub {
          font-size: 10px;
          color: var(--gold);
          letter-spacing: 2px;
          text-transform: uppercase;
        }
        .opc-nav-links {
          display: flex;
          gap: 30px;
          font-size: 13px;
          font-weight: 500;
          color: rgba(255,255,255,.75);
          list-style: none;
          margin: 0;
          padding: 0;
        }
        .opc-nav-links a:hover {
          color: var(--gold);
        }
        .opc-nav-actions {
          display: flex;
          gap: 10px;
        }
        .opc-btn {
          padding: 10px 22px;
          border-radius: 980px;
          font-size: 13px;
          font-weight: 700;
          letter-spacing: .2px;
          transition: transform .2s var(--ease), box-shadow .2s;
          display: inline-block;
          text-decoration: none;
          cursor: pointer;
          border: none;
          font-family: inherit;
        }
        .opc-btn:hover {
          transform: translateY(-2px);
        }
        .opc-btn-ghost {
          border: 1px solid rgba(212,175,55,.5);
          color: var(--gold);
          background: transparent;
        }
        .opc-btn-ghost:hover {
          background: rgba(212,175,55,.08);
          box-shadow: 0 0 20px rgba(212,175,55,.15);
        }
        .opc-btn-gold {
          background: var(--gold);
          color: var(--g-900);
        }
        .opc-btn-gold:hover {
          background: var(--gold-l);
          box-shadow: 0 8px 24px rgba(212,175,55,.4);
        }
        .opc-btn-green {
          background: var(--g-700);
          color: var(--white);
        }
        .opc-btn-green:hover {
          background: var(--g-600);
          box-shadow: 0 8px 24px rgba(27,77,62,.5);
        }
        .opc-mobile-menu-btn {
          display: none;
          font-size: 24px;
          color: var(--white);
          background: none;
          border: none;
          cursor: pointer;
        }

        /* HERO */
        .opc-hero {
          position: relative;
          min-height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
          overflow: hidden;
          padding-top: 68px;
        }
        .opc-hero-bg {
          position: absolute;
          inset: 0;
          background: linear-gradient(160deg, var(--g-900) 0%, var(--g-800) 55%, #0d3326 100%);
        }
        .opc-mountain-svg {
          position: absolute;
          bottom: 0;
          left: 0;
          right: 0;
          width: 100%;
          opacity: .18;
          pointer-events: none;
        }
        .opc-hero-glow {
          position: absolute;
          top: 30%;
          left: 50%;
          transform: translate(-50%, -50%);
          width: 600px;
          height: 600px;
          background: radial-gradient(circle, rgba(212,175,55,.12) 0%, transparent 65%);
          pointer-events: none;
        }
        .opc-hero-stars {
          position: absolute;
          inset: 0;
          background-image:
            radial-gradient(1px 1px at 20% 15%, rgba(255,255,255,.6) 0%, transparent 100%),
            radial-gradient(1px 1px at 70% 8%,  rgba(255,255,255,.4) 0%, transparent 100%),
            radial-gradient(1px 1px at 45% 25%, rgba(255,255,255,.5) 0%, transparent 100%),
            radial-gradient(1px 1px at 85% 20%, rgba(255,255,255,.3) 0%, transparent 100%),
            radial-gradient(1px 1px at 10% 40%, rgba(255,255,255,.3) 0%, transparent 100%);
        }
        .opc-hero-content {
          position: relative;
          z-index: 2;
          width: min(1180px, 100%);
          display: grid;
          grid-template-columns: minmax(360px, 1.08fr) minmax(320px, .92fr);
          gap: clamp(34px, 6vw, 86px);
          align-items: center;
          padding: 36px 28px;
        }
        .opc-hero-copy { text-align: left; }
        .opc-hero-copy .opc-hero-sub { margin-left: 0; }
        .opc-hero-copy .opc-hero-ctas { justify-content: flex-start; }
        .opc-honourees {
          position: relative;
          overflow: hidden;
          padding: 18px 0 18px 18px;
          border: 1px solid rgba(212,175,55,.28);
          border-radius: 20px;
          background: linear-gradient(135deg, rgba(255,255,255,.08), rgba(5,31,22,.3));
          box-shadow: 0 22px 70px rgba(0,0,0,.28);
        }
        .opc-honourees::before, .opc-honourees::after {
          content: '';
          position: absolute;
          z-index: 2;
          top: 0;
          bottom: 0;
          width: 56px;
          pointer-events: none;
        }
        .opc-honourees::before { left: 0; background: linear-gradient(90deg, #0a2a1f, transparent); }
        .opc-honourees::after { right: 0; background: linear-gradient(270deg, #0a2a1f, transparent); }
        .opc-honourees-label {
          display: flex;
          align-items: center;
          gap: 8px;
          margin: 0 0 14px 4px;
          color: var(--gold);
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 2px;
          text-transform: uppercase;
        }
        .opc-honourees-track {
          display: flex;
          gap: 14px;
          width: max-content;
          animation: opc-slide-left 52s linear infinite;
        }
        .opc-honourees:hover .opc-honourees-track { animation-play-state: paused; }
        .opc-honouree-card {
          position: relative;
          width: 200px;
          height: 276px;
          flex: 0 0 auto;
          overflow: hidden;
          border: 1px solid rgba(212,175,55,.4);
          border-radius: 14px;
          background: var(--g-900);
        }
        .opc-honouree-card img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          transition: transform .5s ease;
        }
        .opc-honouree-card:hover img { transform: scale(1.06); }
        .opc-honouree-card::after {
          content: '';
          position: absolute;
          inset: 0;
          background: linear-gradient(to top, rgba(4,20,15,.96) 0%, rgba(4,20,15,.28) 52%, transparent 78%);
        }
        .opc-honouree-caption {
          position: absolute;
          z-index: 1;
          left: 15px;
          right: 15px;
          bottom: 14px;
        }
        .opc-honouree-name { color: var(--white); font-size: 17px; font-weight: 800; line-height: 1.14; }
        .opc-honouree-honor { color: var(--gold); margin-top: 6px; font-size: 10px; font-weight: 700; letter-spacing: .8px; line-height: 1.35; text-transform: uppercase; }
        @keyframes opc-slide-left { from { transform: translateX(0); } to { transform: translateX(-50%); } }
        /* HERO ONLY: editable Pakhtoon Legends coverflow */
        .opc-legends-coverflow {
          position: relative;
          min-width: 0;
          padding: 18px 12px 20px;
          border: 1px solid rgba(212,175,55,.28);
          border-radius: 20px;
          background: linear-gradient(135deg, rgba(255,255,255,.08), rgba(5,31,22,.3));
          box-shadow: 0 22px 70px rgba(0,0,0,.28);
        }
        .opc-legends-coverflow-frame {
          position: relative;
          height: 330px;
          outline: none;
          cursor: grab;
          touch-action: pan-y;
          perspective: 860px;
        }
        .opc-legends-coverflow-frame:active { cursor: grabbing; }
        .opc-legends-coverflow-frame:focus-visible { box-shadow: 0 0 0 2px var(--gold); border-radius: 16px; }
        .opc-legends-coverflow-track { position: relative; width: 100%; height: 100%; transform-style: preserve-3d; }
        .opc-legends-coverflow-card {
          position: absolute;
          top: 10px;
          left: 50%;
          width: clamp(165px, 17vw, 222px);
          aspect-ratio: .72;
          overflow: hidden;
          border: 1px solid rgba(255,255,255,.22);
          border-radius: 18px;
          background: var(--g-800);
          box-shadow: 0 22px 48px rgba(0,0,0,.38);
          transform-style: preserve-3d;
          will-change: transform, opacity;
          transition: border-color .2s ease, box-shadow .2s ease;
        }
        .opc-legends-coverflow-card.is-active { border-color: rgba(212,175,55,.95); box-shadow: 0 25px 58px rgba(0,0,0,.5), 0 0 0 1px rgba(212,175,55,.2); }
        .opc-legends-coverflow-card img { display: block; width: 100%; height: 100%; object-fit: cover; user-select: none; pointer-events: none; }
        .opc-legends-coverflow-card-placeholder { display: grid; width: 100%; height: 100%; place-items: center; background: radial-gradient(circle at 30% 20%, rgba(212,175,55,.28), transparent 38%), linear-gradient(145deg, var(--g-600), var(--g-900)); color: var(--gold); font-size: clamp(34px, 5vw, 62px); font-weight: 900; letter-spacing: 3px; }
        .opc-legends-coverflow-card-shade { position: absolute; inset: 0; background: linear-gradient(to top, rgba(5,31,22,.72), transparent 48%); pointer-events: none; }
        .opc-legends-coverflow-card-index { position: absolute; top: 12px; left: 12px; z-index: 2; padding: 5px 8px; border: 1px solid rgba(255,255,255,.35); border-radius: 99px; background: rgba(5,31,22,.58); color: var(--cream); font-size: 9px; font-weight: 800; letter-spacing: 1.2px; backdrop-filter: blur(8px); }
        .opc-legends-coverflow-nav { position: absolute; top: 50%; z-index: 200; display: grid; width: 38px; height: 38px; place-items: center; border: 1px solid rgba(212,175,55,.6); border-radius: 50%; background: rgba(5,31,22,.78); color: var(--gold); transform: translateY(-50%); transition: background .2s ease, transform .2s ease; }
        .opc-legends-coverflow-nav:hover { background: rgba(212,175,55,.2); transform: translateY(-50%) scale(1.06); }
        .opc-legends-coverflow-prev { left: 4px; }
        .opc-legends-coverflow-next { right: 4px; }
        .opc-legends-coverflow-caption { min-height: 122px; padding: 3px 12px 0; text-align: center; }
        .opc-legends-coverflow-category { color: var(--gold); font-size: 9px; font-weight: 800; letter-spacing: 1.7px; text-transform: uppercase; }
        .opc-legends-coverflow-caption h2 { margin: 7px 0 0; color: var(--white); font-family: Georgia, serif; font-size: clamp(22px, 2.7vw, 31px); line-height: 1.04; }
        .opc-legends-coverflow-honor { margin: 6px 0 0; color: var(--gold); font-size: 10px; font-weight: 700; letter-spacing: .8px; line-height: 1.35; text-transform: uppercase; }
        .opc-legends-coverflow-legacy { max-width: 360px; margin: 8px auto 0; color: rgba(255,255,255,.58); font-size: 11px; line-height: 1.45; }
        .opc-legends-coverflow-dots { display: flex; justify-content: center; align-items: center; gap: 6px; margin-top: 7px; }
        .opc-legends-coverflow-dots button { width: 7px; height: 7px; padding: 0; border: 0; border-radius: 50%; background: rgba(255,255,255,.34); transition: width .2s ease, background .2s ease; }
        .opc-legends-coverflow-dots button.is-active { width: 22px; border-radius: 99px; background: var(--gold); }
        @media (max-width: 768px) {
          .opc-legends-coverflow { padding-inline: 4px; }
          .opc-legends-coverflow-frame { height: 285px; }
          .opc-legends-coverflow-card { width: clamp(150px, 44vw, 198px); }
          .opc-legends-coverflow-legacy { font-size: 10px; }
        }
        .opc-hero-eyebrow {
          display: inline-flex;
          align-items: center;
          gap: 10px;
          background: rgba(212,175,55,.1);
          border: 1px solid rgba(212,175,55,.25);
          border-radius: 980px;
          padding: 8px 18px;
          font-size: 12px;
          font-weight: 600;
          letter-spacing: 2px;
          text-transform: uppercase;
          color: var(--gold);
          margin-bottom: 28px;
        }
        .opc-hero-eyebrow span {
          width: 5px;
          height: 5px;
          border-radius: 50%;
          background: var(--gold);
        }
        .opc-hero h1 {
          font-size: clamp(38px, 7vw, 82px);
          font-weight: 900;
          letter-spacing: -2px;
          line-height: .96;
          color: var(--white);
          margin-bottom: 10px;
        }
        .opc-hero h1 em {
          font-style: normal;
          color: var(--gold);
          display: block;
        }
        .opc-hero-sub {
          font-size: clamp(14px, 2vw, 18px);
          color: rgba(255,255,255,.6);
          margin: 20px auto 36px;
          max-width: 520px;
          line-height: 1.6;
        }
        .opc-hero-ctas {
          display: flex;
          gap: 14px;
          justify-content: center;
          flex-wrap: wrap;
          margin-bottom: 60px;
        }
        .opc-scroll-indicator {
          position: absolute;
          bottom: 30px;
          left: 50%;
          transform: translateX(-50%);
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 8px;
          font-size: 10px;
          letter-spacing: 2px;
          text-transform: uppercase;
          color: rgba(255,255,255,.35);
          animation: opc-bob 2s ease-in-out infinite;
        }
        .opc-scroll-indicator .arrow {
          width: 1px;
          height: 40px;
          background: linear-gradient(to bottom, rgba(212,175,55,.6), transparent);
        }
        @keyframes opc-bob {
          0%, 100% { transform: translateX(-50%) translateY(0); }
          50% { transform: translateX(-50%) translateY(6px); }
        }

        /* MEMBERSHIP CARD SECTION */
        .opc-card-section {
          padding: 100px 0;
          background: var(--g-800);
          position: relative;
          overflow: hidden;
        }
        .opc-card-section::before {
          content: "";
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          height: 1px;
          background: linear-gradient(90deg, transparent, var(--gold), transparent);
        }
        .opc-card-layout {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 64px;
          align-items: center;
        }
        .opc-card-copy h2 {
          font-size: clamp(28px, 4vw, 44px);
          font-weight: 900;
          letter-spacing: -1px;
          margin-bottom: 16px;
          color: var(--white);
        }
        .opc-card-copy h2 span {
          color: var(--gold);
        }
        .opc-card-copy p {
          color: rgba(255,255,255,.65);
          font-size: 15px;
          line-height: 1.7;
          margin-bottom: 28px;
        }
        .opc-card-features {
          display: flex;
          flex-direction: column;
          gap: 14px;
          margin-bottom: 34px;
        }
        .opc-card-feature {
          display: flex;
          align-items: flex-start;
          gap: 12px;
          font-size: 14px;
        }
        .opc-card-feature .icon {
          width: 30px;
          height: 30px;
          border-radius: 8px;
          background: rgba(212,175,55,.15);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 14px;
          flex-shrink: 0;
        }

        /* The actual membership card visual */
        .opc-card-item {
          width: 100%;
          max-width: 420px;
          margin: 0 auto;
          aspect-ratio: 1.586;
          border-radius: 22px;
          background: linear-gradient(135deg, var(--g-700) 0%, var(--g-900) 60%, #082015 100%);
          border: 1px solid rgba(212,175,55,.3);
          box-shadow:
            0 40px 80px rgba(0,0,0,.6),
            0 0 0 1px rgba(212,175,55,.1),
            inset 0 1px 0 rgba(255,255,255,.05);
          padding: 26px 28px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          position: relative;
          overflow: hidden;
          transition: transform .4s var(--ease);
          cursor: pointer;
        }
        .opc-card-item::before {
          content: "";
          position: absolute;
          right: -20px;
          bottom: -20px;
          width: 200px;
          height: 200px;
          background: radial-gradient(circle, rgba(212,175,55,.08), transparent 70%);
          border-radius: 50%;
        }
        .opc-card-top {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          position: relative;
          z-index: 2;
        }
        .opc-card-emblem {
          width: 44px;
          height: 44px;
          border-radius: 50%;
          background: #fff;
          border: 1px solid var(--gold);
          display: flex;
          align-items: center;
          justify-content: center;
          overflow: hidden;
          flex-shrink: 0;
        }
        .opc-card-emblem img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
        }
        .opc-card-org {
          text-align: right;
        }
        .opc-card-org .org-name {
          font-size: 11px;
          font-weight: 800;
          letter-spacing: 1.5px;
          color: var(--gold);
        }
        .opc-card-org .org-sub {
          font-size: 9px;
          color: rgba(255,255,255,.5);
          letter-spacing: 1px;
        }
        .opc-card-mid {
          position: relative;
          z-index: 2;
        }
        .opc-card-mid .member-name {
          font-size: 20px;
          font-weight: 800;
          color: var(--white);
          letter-spacing: -.3px;
        }
        .opc-card-mid .member-title {
          font-size: 11px;
          color: var(--gold);
          letter-spacing: 1px;
          text-transform: uppercase;
          margin-top: 2px;
        }
        .opc-card-bottom {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          position: relative;
          z-index: 2;
        }
        .opc-member-id {
          font-family: monospace;
          font-size: 12px;
          color: rgba(255,255,255,.6);
          letter-spacing: 1px;
        }
        .opc-card-valid {
          font-size: 10px;
          color: rgba(255,255,255,.45);
          text-align: right;
        }
        .opc-card-valid span {
          display: block;
          color: rgba(255,255,255,.7);
          font-size: 11px;
          font-weight: 600;
        }
        .opc-card-item::after {
          content: "";
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          height: 3px;
          background: linear-gradient(90deg, transparent, var(--gold), var(--gold-l), var(--gold), transparent);
        }

        /* PILLARS */
        .opc-pillars-section {
          padding: 100px 0;
          background: var(--g-900);
        }
        .opc-section-label {
          font-size: 11px;
          letter-spacing: 3px;
          text-transform: uppercase;
          color: var(--gold);
          margin-bottom: 14px;
          display: flex;
          align-items: center;
          gap: 10px;
        }
        .opc-section-label::before {
          content: "";
          width: 28px;
          height: 1px;
          background: var(--gold);
        }
        .opc-section-head h2 {
          font-size: clamp(28px, 4vw, 46px);
          font-weight: 900;
          letter-spacing: -1px;
          margin-bottom: 14px;
          color: var(--white);
        }
        .opc-section-head p {
          color: rgba(255,255,255,.6);
          font-size: 15px;
          line-height: 1.7;
          max-width: 540px;
        }
        .opc-pillars-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 20px;
          margin-top: 56px;
        }
        .opc-pillar-card {
          background: rgba(255,255,255,.03);
          border: 1px solid rgba(255,255,255,.07);
          border-radius: var(--radius-md);
          padding: 32px 28px;
          transition: border-color .3s, background .3s, transform .3s var(--ease);
          position: relative;
          overflow: hidden;
        }
        .opc-pillar-card:hover {
          border-color: rgba(212,175,55,.35);
          background: rgba(212,175,55,.04);
          transform: translateY(-4px);
        }
        .opc-pillar-card::before {
          content: "";
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          height: 2px;
          background: linear-gradient(90deg, transparent, var(--gold), transparent);
          opacity: 0;
          transition: opacity .3s;
        }
        .opc-pillar-card:hover::before {
          opacity: 1;
        }
        .opc-pillar-icon {
          font-size: 28px;
          margin-bottom: 20px;
        }
        .opc-pillar-card h3 {
          font-size: 18px;
          font-weight: 800;
          margin-bottom: 10px;
          letter-spacing: -.3px;
          color: var(--white);
        }
        .opc-pillar-card p {
          font-size: 13px;
          color: rgba(255,255,255,.55);
          line-height: 1.7;
        }

        /* CABINET */
        .opc-cabinet-section {
          padding: 100px 0;
          background: linear-gradient(180deg, var(--g-900) 0%, var(--g-800) 100%);
        }
        .opc-cabinet-president {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 48px;
          align-items: center;
          margin-bottom: 64px;
          background: rgba(255,255,255,.03);
          border: 1px solid rgba(212,175,55,.2);
          border-radius: var(--radius-lg);
          padding: 40px;
        }
        .opc-president-avatar {
          width: 120px;
          height: 120px;
          border-radius: 50%;
          background: linear-gradient(135deg, var(--g-600), var(--g-400));
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 44px;
          border: 3px solid var(--gold);
          box-shadow: 0 0 40px rgba(212,175,55,.25);
          margin-bottom: 16px;
        }
        .opc-president-info .role {
          font-size: 11px;
          letter-spacing: 2px;
          text-transform: uppercase;
          color: var(--gold);
          margin-bottom: 8px;
        }
        .opc-president-info .name {
          font-size: 26px;
          font-weight: 900;
          letter-spacing: -.5px;
          margin-bottom: 10px;
          color: var(--white);
        }
        .opc-president-info p {
          font-size: 13px;
          color: rgba(255,255,255,.6);
          line-height: 1.7;
        }
        .opc-president-stats {
          display: flex;
          flex-direction: column;
          gap: 16px;
        }
        .opc-pres-stat {
          background: rgba(212,175,55,.08);
          border: 1px solid rgba(212,175,55,.15);
          border-radius: 12px;
          padding: 20px;
          text-align: center;
        }
        .opc-pres-stat .num {
          font-size: 28px;
          font-weight: 900;
          color: var(--gold);
        }
        .opc-pres-stat .lbl {
          font-size: 11px;
          color: rgba(255,255,255,.5);
          margin-top: 4px;
        }
        .opc-cabinet-slider-wrap {
          position: relative;
        }
        .opc-cabinet-grid {
          display: flex;
          gap: 18px;
          overflow-x: auto;
          overscroll-behavior-x: contain;
          scroll-behavior: smooth;
          scroll-snap-type: x mandatory;
          padding: 4px 4px 16px;
          scrollbar-width: thin;
          scrollbar-color: rgba(212,175,55,.6) transparent;
        }
        .opc-cabinet-grid::-webkit-scrollbar {
          height: 6px;
        }
        .opc-cabinet-grid::-webkit-scrollbar-thumb {
          background: rgba(212,175,55,.6);
          border-radius: 999px;
        }
        .opc-cabinet-slider-button {
          position: absolute;
          top: 50%;
          z-index: 2;
          width: 42px;
          height: 42px;
          border: 1px solid rgba(212,175,55,.5);
          border-radius: 50%;
          background: rgba(10,42,31,.9);
          color: var(--gold);
          font-size: 28px;
          line-height: 1;
          cursor: pointer;
          transform: translateY(-50%);
          transition: background .2s, transform .2s;
        }
        .opc-cabinet-slider-button:hover {
          background: var(--g-700);
          transform: translateY(-50%) scale(1.05);
        }
        .opc-cabinet-slider-button.prev { left: -18px; }
        .opc-cabinet-slider-button.next { right: -18px; }
        .opc-cabinet-slider-hint {
          margin: 2px 0 0;
          color: rgba(255,255,255,.5);
          font-size: 12px;
          text-align: center;
        }
        .opc-cabinet-card {
          flex: 0 0 clamp(230px, 27vw, 292px);
          scroll-snap-align: start;
          background: rgba(255,255,255,.03);
          border: 1px solid rgba(255,255,255,.07);
          border-radius: var(--radius-md);
          padding: 24px 20px;
          text-align: center;
          transition: border-color .3s, background .3s, transform .3s var(--ease);
        }
        .opc-cabinet-card:hover {
          border-color: rgba(212,175,55,.3);
          background: rgba(212,175,55,.04);
          transform: translateY(-4px);
        }
        .opc-cabinet-avatar {
          width: 76px;
          height: 76px;
          overflow: hidden;
          border-radius: 50%;
          background: linear-gradient(135deg, var(--g-700), var(--g-600));
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 22px;
          margin: 0 auto 14px;
          border: 2px solid rgba(212,175,55,.45);
          color: var(--gold);
          font-weight: 800;
        }
        .opc-cabinet-avatar img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
        }
        .opc-cabinet-card .role {
          font-size: 10px;
          letter-spacing: 1.5px;
          text-transform: uppercase;
          color: var(--gold);
          margin-bottom: 6px;
        }
        .opc-cabinet-card .name {
          font-size: 14px;
          font-weight: 700;
          color: var(--white);
        }
        .opc-cabinet-order {
          margin-top: 10px;
          color: rgba(255,255,255,.4);
          font-size: 10px;
          letter-spacing: .8px;
          text-transform: uppercase;
        }
        .opc-cabinet-card .origin {
          font-size: 12px;
          color: rgba(255,255,255,.45);
          margin-top: 4px;
        }

        /* NEWS */
        .opc-news-section {
          padding: 100px 0;
          background: var(--g-900);
        }
        .opc-successful-events, .opc-event-comments {
          margin-top: 56px;
        }
        .opc-successful-events-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 18px;
          margin-top: 18px;
        }
        .opc-successful-event, .opc-event-comment-card {
          border: 1px solid rgba(212,175,55,.2);
          border-radius: var(--radius-md);
          background: rgba(255,255,255,.04);
          padding: 18px;
        }
        .opc-successful-event-image {
          height: 150px;
          overflow: hidden;
          border-radius: 10px;
          background: rgba(255,255,255,.08);
          display: grid;
          place-items: center;
          color: var(--gold);
          font-size: 28px;
          margin-bottom: 15px;
        }
        .opc-successful-event-image img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }
        .opc-successful-event h3, .opc-event-comment-heading h3 {
          color: var(--white);
          font-size: 16px;
          margin: 0 0 8px;
        }
        .opc-successful-event p {
          color: rgba(255,255,255,.62);
          font-size: 13px;
          line-height: 1.6;
          margin: 0;
        }
        @media (max-width: 768px) {
          .opc-successful-events-grid { grid-template-columns: 1fr; }
        }
        .opc-news-grid {
          display: grid;
          grid-template-columns: 2fr 1fr;
          gap: 24px;
          margin-top: 48px;
        }
        .opc-news-featured {
          background: rgba(255,255,255,.03);
          border: 1px solid rgba(255,255,255,.08);
          border-radius: var(--radius-lg);
          overflow: hidden;
          transition: border-color .3s;
          text-decoration: none;
          color: inherit;
          display: block;
        }
        .opc-news-featured:hover {
          border-color: rgba(212,175,55,.3);
        }
        .opc-news-img {
          height: 240px;
          background: linear-gradient(135deg, var(--g-700), var(--g-600));
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 60px;
        }
        .opc-news-body {
          padding: 28px;
        }
        .opc-news-tag {
          font-size: 10px;
          letter-spacing: 2px;
          text-transform: uppercase;
          color: var(--gold);
          margin-bottom: 10px;
        }
        .opc-news-body h3 {
          font-size: 20px;
          font-weight: 800;
          letter-spacing: -.3px;
          margin-bottom: 10px;
          line-height: 1.3;
          color: var(--white);
        }
        .opc-news-body p {
          font-size: 13px;
          color: rgba(255,255,255,.55);
          line-height: 1.6;
          margin-bottom: 16px;
        }
        .opc-news-meta {
          font-size: 12px;
          color: rgba(255,255,255,.35);
        }
        .opc-news-list {
          display: flex;
          flex-direction: column;
          gap: 16px;
        }
        .opc-news-item {
          display: flex;
          gap: 16px;
          align-items: flex-start;
          background: rgba(255,255,255,.03);
          border: 1px solid rgba(255,255,255,.07);
          border-radius: var(--radius-sm);
          padding: 16px;
          transition: border-color .3s;
          text-decoration: none;
          color: inherit;
        }
        .opc-news-item:hover {
          border-color: rgba(212,175,55,.25);
        }
        .opc-news-item-img {
          width: 60px;
          height: 60px;
          border-radius: 10px;
          flex-shrink: 0;
          background: var(--g-700);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 24px;
        }
        .opc-news-item h4 {
          font-size: 13px;
          font-weight: 700;
          line-height: 1.4;
          margin-bottom: 4px;
          color: var(--white);
        }
        .opc-news-item p {
          font-size: 11px;
          color: rgba(255,255,255,.4);
        }

        /* ELECTIONS */
        .opc-elections-section {
          padding: 100px 0;
          background: var(--g-800);
          position: relative;
          overflow: hidden;
        }
        .opc-elections-section::before {
          content: "";
          position: absolute;
          inset: 0;
          background: repeating-linear-gradient(
            45deg,
            transparent, transparent 40px,
            rgba(212,175,55,.02) 40px, rgba(212,175,55,.02) 41px
          );
        }
        .opc-elections-inner {
          position: relative;
          z-index: 1;
        }
        .opc-election-card {
          background: rgba(10,42,31,.8);
          border: 1px solid rgba(212,175,55,.25);
          border-radius: var(--radius-lg);
          padding: 40px;
          display: grid;
          grid-template-columns: 1fr auto;
          gap: 32px;
          align-items: center;
          margin-bottom: 20px;
        }
        .opc-election-card h3 {
          font-size: 22px;
          font-weight: 900;
          letter-spacing: -.4px;
          margin-bottom: 8px;
          color: var(--white);
        }
        .opc-election-card p {
          color: rgba(255,255,255,.6);
          font-size: 14px;
          margin-bottom: 20px;
        }
        .opc-candidate-row {
          display: flex;
          gap: 14px;
          flex-wrap: wrap;
        }
        .opc-candidate-chip {
          display: flex;
          align-items: center;
          gap: 8px;
          background: rgba(255,255,255,.05);
          border: 1px solid rgba(255,255,255,.1);
          border-radius: 980px;
          padding: 8px 14px;
          font-size: 12px;
        }
        .opc-candidate-chip .dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: var(--g-400);
        }
        .opc-election-countdown {
          text-align: center;
        }
        .opc-countdown-box {
          background: rgba(212,175,55,.1);
          border: 1px solid rgba(212,175,55,.25);
          border-radius: var(--radius-md);
          padding: 24px;
          min-width: 180px;
        }
        .opc-countdown-num {
          font-size: 36px;
          font-weight: 900;
          color: var(--gold);
          letter-spacing: -1px;
        }
        .opc-countdown-lbl {
          font-size: 10px;
          letter-spacing: 2px;
          text-transform: uppercase;
          color: rgba(255,255,255,.5);
        }

        /* DONATIONS */
        .opc-donations-section {
          padding: 100px 0;
          background: var(--g-900);
        }
        .opc-donate-layout {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 48px;
          align-items: center;
          margin-top: 48px;
        }
        .opc-donate-progress {
          margin-bottom: 28px;
        }
        .opc-progress-label {
          display: flex;
          justify-content: space-between;
          font-size: 13px;
          color: rgba(255,255,255,.65);
          margin-bottom: 8px;
        }
        .opc-progress-bar {
          height: 8px;
          background: rgba(255,255,255,.08);
          border-radius: 980px;
          overflow: hidden;
        }
        .opc-progress-fill {
          height: 100%;
          background: linear-gradient(90deg, var(--gold-d), var(--gold));
          border-radius: 980px;
          width: 64%;
          transition: width 1s var(--ease-smooth);
        }
        .opc-donate-goal {
          font-size: 12px;
          color: rgba(255,255,255,.4);
          margin-top: 6px;
        }
        .opc-donate-amounts {
          display: flex;
          gap: 10px;
          flex-wrap: wrap;
          margin-bottom: 24px;
        }
        .opc-amount-btn {
          padding: 10px 20px;
          border-radius: 980px;
          border: 1px solid rgba(255,255,255,.15);
          font-size: 14px;
          font-weight: 700;
          color: var(--cream);
          background: transparent;
          cursor: pointer;
          transition: .2s;
        }
        .opc-amount-btn.active, .opc-amount-btn:hover {
          background: var(--gold);
          color: var(--g-900);
          border-color: var(--gold);
        }
        .opc-donate-card {
          background: rgba(212,175,55,.06);
          border: 1px solid rgba(212,175,55,.2);
          border-radius: var(--radius-lg);
          padding: 36px;
        }
        .opc-donate-card h3 {
          font-size: 20px;
          font-weight: 800;
          margin-bottom: 8px;
          color: var(--white);
        }
        .opc-donate-card p {
          color: rgba(255,255,255,.6);
          font-size: 13px;
          margin-bottom: 24px;
        }
        .opc-bank-info {
          background: rgba(0,0,0,.2);
          border-radius: var(--radius-sm);
          padding: 16px;
          font-size: 12px;
          color: rgba(255,255,255,.6);
          line-height: 2;
          margin-bottom: 20px;
        }
        .opc-bank-info strong {
          color: var(--white);
          display: block;
        }

        /* SERVICES */
        .opc-services-section {
          padding: 100px 0;
          background: var(--g-800);
        }
        .opc-services-grid {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 20px;
          margin-top: 48px;
        }
        .opc-service-card {
          background: rgba(255,255,255,.03);
          border: 1px solid rgba(255,255,255,.07);
          border-radius: var(--radius-md);
          padding: 28px;
          transition: border-color .3s, background .3s, transform .3s var(--ease);
          display: flex;
          gap: 18px;
        }
        .opc-service-card:hover {
          border-color: rgba(212,175,55,.3);
          background: rgba(212,175,55,.04);
          transform: translateY(-3px);
        }
        .opc-service-icon {
          width: 50px;
          height: 50px;
          border-radius: 14px;
          background: rgba(212,175,55,.1);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 22px;
          flex-shrink: 0;
        }
        .opc-service-card h4 {
          font-size: 16px;
          font-weight: 800;
          margin-bottom: 6px;
          color: var(--white);
        }
        .opc-service-card p {
          font-size: 13px;
          color: rgba(255,255,255,.55);
          line-height: 1.6;
        }
        .opc-service-card a {
          font-size: 12px;
          color: var(--gold);
          font-weight: 600;
          margin-top: 10px;
          display: inline-block;
          text-decoration: none;
        }

        /* JOIN CTA */
        .opc-cta-section {
          padding: 120px 0;
          text-align: center;
          background: linear-gradient(180deg, var(--g-800), var(--g-900));
          position: relative;
          overflow: hidden;
        }
        .opc-cta-glow {
          position: absolute;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          width: 800px;
          height: 400px;
          background: radial-gradient(ellipse, rgba(212,175,55,.1) 0%, transparent 65%);
          pointer-events: none;
        }
        .opc-cta-section h2 {
          font-size: clamp(32px, 5vw, 60px);
          font-weight: 900;
          letter-spacing: -1.5px;
          margin-bottom: 16px;
          color: var(--white);
        }
        .opc-cta-section h2 span {
          color: var(--gold);
        }
        .opc-cta-section p {
          color: rgba(255,255,255,.6);
          font-size: 16px;
          max-width: 480px;
          margin: 0 auto 36px;
          line-height: 1.6;
        }
        .opc-cta-section .btns {
          display: flex;
          gap: 14px;
          justify-content: center;
          flex-wrap: wrap;
        }

        /* FOOTER */
        .opc-footer {
          background: var(--g-900);
          border-top: 1px solid rgba(255,255,255,.06);
          padding: 64px 0 28px;
        }
        .opc-footer-grid {
          display: grid;
          grid-template-columns: 2fr repeat(3, 1fr);
          gap: 32px;
          margin-bottom: 48px;
        }
        .opc-footer-brand .emblem {
          width: 58px;
          height: 58px;
          border-radius: 50%;
          background: #fff;
          border: 2px solid var(--gold);
          display: flex;
          align-items: center;
          justify-content: center;
          overflow: hidden;
          margin-bottom: 14px;
        }
        .opc-footer-brand .emblem img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
        }
        .opc-footer-brand p {
          font-size: 13px;
          color: rgba(255,255,255,.45);
          line-height: 1.7;
          max-width: 260px;
        }
        .opc-footer-col h5 {
          font-size: 12px;
          font-weight: 700;
          letter-spacing: 1px;
          text-transform: uppercase;
          color: var(--gold);
          margin-bottom: 16px;
        }
        .opc-footer-col ul {
          list-style: none;
          padding: 0;
          margin: 0;
        }
        .opc-footer-col ul li {
          margin-bottom: 10px;
        }
        .opc-footer-col ul li a {
          font-size: 13px;
          color: rgba(255,255,255,.45);
          transition: .2s;
          text-decoration: none;
        }
        .opc-footer-col ul li a:hover {
          color: var(--white);
        }
        .opc-social-row {
          display: flex;
          gap: 10px;
          margin-top: 18px;
        }
        .opc-social-row a {
          width: 36px;
          height: 36px;
          border-radius: 50%;
          background: rgba(255,255,255,.06);
          border: 1px solid rgba(255,255,255,.1);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 14px;
          transition: .2s;
          text-decoration: none;
        }
        .opc-social-row a:hover {
          background: rgba(212,175,55,.15);
          border-color: rgba(212,175,55,.4);
        }
        .opc-footer-bottom {
          border-top: 1px solid rgba(255,255,255,.06);
          padding-top: 24px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          font-size: 12px;
          color: rgba(255,255,255,.3);
          flex-wrap: wrap;
          gap: 10px;
        }
        .opc-footer-bottom a {
          color: rgba(255,255,255,.35);
          text-decoration: none;
        }
        .opc-footer-bottom a:hover {
          color: var(--gold);
        }

        /* TOAST */
        .opc-toast {
          position: fixed;
          bottom: 28px;
          right: 28px;
          z-index: 2000;
          background: var(--g-700);
          border: 1px solid rgba(212,175,55,.3);
          border-radius: 14px;
          padding: 16px 20px;
          font-size: 13px;
          box-shadow: 0 20px 50px rgba(0,0,0,.5);
          transform: translateY(80px);
          opacity: 0;
          transition: transform .4s var(--ease), opacity .4s;
          max-width: 300px;
          pointer-events: none;
        }
        .opc-toast.show {
          transform: translateY(0);
          opacity: 1;
          pointer-events: auto;
        }
        .opc-toast strong {
          color: var(--gold);
        }

        /* MOBILE NAV DRAWER */
        .opc-mobile-nav {
          position: fixed;
          inset: 0;
          z-index: 2000;
          background: var(--g-900);
          transform: translateX(100%);
          transition: transform .4s var(--ease-smooth);
          display: flex;
          flex-direction: column;
          padding: 28px;
        }
        .opc-mobile-nav.open {
          transform: translateX(0);
        }
        .opc-mobile-nav-head {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 40px;
        }
        .opc-mobile-nav a {
          display: block;
          font-size: 22px;
          font-weight: 800;
          color: var(--white);
          padding: 14px 0;
          border-bottom: 1px solid rgba(255,255,255,.06);
          letter-spacing: -.4px;
          text-decoration: none;
        }
        .opc-mobile-nav a:hover {
          color: var(--gold);
        }
        .opc-close-btn {
          font-size: 24px;
          color: rgba(255,255,255,.6);
          background: none;
          border: none;
          cursor: pointer;
        }

        /* RESPONSIVE */
        @media (max-width: 1000px) {
          .opc-hero { min-height: auto; padding: 112px 0 92px; }
          .opc-hero-content { grid-template-columns: 1fr; gap: 32px; max-width: 760px; }
          .opc-honourees { order: 1; }
          .opc-hero-copy { order: 2; text-align: center; }
          .opc-hero-copy .opc-hero-sub { margin-left: auto; }
          .opc-hero-copy .opc-hero-ctas { justify-content: center; }
          .opc-card-layout { grid-template-columns: 1fr; }
          .opc-cabinet-president { grid-template-columns: 1fr; }
          .opc-president-stats { flex-direction: row; flex-wrap: wrap; }
          .opc-pres-stat { flex: 1; min-width: 120px; }
          .opc-donate-layout { grid-template-columns: 1fr; }
          .opc-footer-grid { grid-template-columns: 1fr 1fr; }
        }
        @media (max-width: 768px) {
          .opc-nav-links { display: none; }
          .opc-nav-actions { display: none; }
          .opc-mobile-menu-btn { display: block; }
          .opc-pillars-grid { grid-template-columns: 1fr; }
          .opc-cabinet-card { flex-basis: min(78vw, 292px); }
          .opc-cabinet-slider-button.prev { left: -8px; }
          .opc-cabinet-slider-button.next { right: -8px; }
          .opc-news-grid { grid-template-columns: 1fr; }
          .opc-election-card { grid-template-columns: 1fr; }
          .opc-services-grid { grid-template-columns: 1fr; }
          .opc-honouree-card { width: 178px; height: 240px; }
          .opc-honouree-name { font-size: 15px; }
          .opc-honouree-honor { font-size: 9px; }
          .opc-footer-grid { grid-template-columns: 1fr; }
        }
        @media (max-width: 480px) {
          .opc-cabinet-card { flex-basis: 78vw; }
          .opc-cabinet-slider-button { width: 36px; height: 36px; font-size: 23px; }
          .opc-card-item { transform: rotate(-2deg); }
        }

        /* ════════════════════════════════════════════════════════
           PROFESSIONAL REFINEMENT — design system pass (2026)
           Deep green + gold identity, Inter / Playfair typography,
           alternating light sections, calmer shadows and spacing.
           Presentation only; no content or behaviour changes.
           ════════════════════════════════════════════════════════ */
        .opc-design-root {
          --ink: #1d2a24;
          --ink-soft: #4b5a52;
          --paper: #faf6ed;
          --paper-card: #ffffff;
          --line-light: #e7dfc9;
          --shadow-card: 0 1px 2px rgba(10,42,31,.05), 0 10px 30px rgba(10,42,31,.07);
          --shadow-card-hover: 0 2px 4px rgba(10,42,31,.06), 0 18px 42px rgba(10,42,31,.12);
          font-family: 'Inter', -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif;
          letter-spacing: -.01em;
        }
        .opc-design-root ::selection { background: rgba(212,175,55,.35); }
        .opc-design-root a:focus-visible,
        .opc-design-root button:focus-visible {
          outline: 2px solid var(--gold);
          outline-offset: 3px;
          border-radius: 6px;
        }
        .opc-design-root h1,
        .opc-design-root h2,
        .opc-legends-coverflow-caption h2 {
          font-family: 'Playfair Display', Georgia, serif;
          font-weight: 700;
          letter-spacing: -.015em;
        }

        /* Header — quieter, always legible */
        .opc-header {
          background: linear-gradient(180deg, rgba(8,34,25,.92), rgba(8,34,25,.78));
          backdrop-filter: blur(14px) saturate(150%);
          border-bottom: 1px solid rgba(212,175,55,.18);
        }
        .opc-header.scrolled { background: rgba(8,34,25,.96); }
        .opc-nav { height: 72px; }
        .opc-emblem { box-shadow: 0 2px 10px rgba(0,0,0,.35); }
        .opc-brand-text .name { font-family: 'Playfair Display', Georgia, serif; font-size: 17px; font-weight: 700; }
        .opc-nav-links a { position: relative; padding: 6px 0; transition: color .2s; }
        .opc-nav-links a::after {
          content: ""; position: absolute; left: 0; right: 100%; bottom: 0;
          height: 2px; background: var(--gold); transition: right .25s ease;
        }
        .opc-nav-links a:hover::after { right: 0; }
        .opc-mobile-menu-btn { display: none; align-items: center; justify-content: center; width: 42px; height: 42px; }

        /* Buttons — consistent, restrained */
        .opc-btn {
          border-radius: 10px;
          padding: 11px 22px;
          font-weight: 600;
          letter-spacing: 0;
          box-shadow: none;
          transition: background .2s, color .2s, border-color .2s, transform .2s, box-shadow .2s;
        }
        .opc-btn:hover { transform: translateY(-1px); }
        .opc-btn:active { transform: translateY(0); }
        .opc-btn-gold { box-shadow: 0 6px 18px rgba(212,175,55,.28); }
        .opc-btn-gold:hover { box-shadow: 0 10px 24px rgba(212,175,55,.34); }
        .opc-btn-ghost:hover { box-shadow: none; }
        .opc-btn-green:hover { box-shadow: 0 10px 24px rgba(27,77,62,.35); }

        /* Hero — calmer, editorial */
        .opc-hero { min-height: auto; padding: 148px 0 104px; }
        .opc-hero-stars { opacity: .35; }
        .opc-mountain-svg { opacity: .1; }
        .opc-hero-eyebrow { letter-spacing: 1.6px; font-size: 11px; padding: 7px 16px; margin-bottom: 24px; }
        .opc-hero h1 { font-size: clamp(40px, 5.6vw, 68px); line-height: 1.08; margin-bottom: 6px; }
        .opc-hero h1 em { font-style: italic; font-weight: 600; }
        .opc-hero-sub { color: rgba(255,255,255,.72); line-height: 1.75; }
        .opc-hero-ctas { margin-bottom: 0; }
        .opc-legends-coverflow, .opc-honourees {
          border-radius: 18px;
          background: linear-gradient(160deg, rgba(255,255,255,.06), rgba(5,31,22,.42));
          box-shadow: 0 24px 60px rgba(0,0,0,.32);
        }
        .opc-scroll-indicator { display: none; }

        /* Section rhythm */
        .opc-card-section, .opc-pillars-section, .opc-cabinet-section,
        .opc-news-section, .opc-elections-section, .opc-services-section {
          padding: 92px 0;
        }
        .opc-section-label { font-weight: 700; letter-spacing: 2.4px; }
        .opc-section-head h2, .opc-card-copy h2 {
          font-size: clamp(30px, 3.8vw, 44px);
          line-height: 1.15;
        }
        .opc-section-head p, .opc-card-copy p { font-size: 15.5px; line-height: 1.75; }

        /* Light sections — pillars, news, services */
        .opc-pillars-section, .opc-news-section, .opc-services-section {
          background: var(--paper);
          color: var(--ink);
        }
        .opc-pillars-section .opc-section-head h2,
        .opc-news-section .opc-section-head h2,
        .opc-services-section .opc-section-head h2 { color: var(--g-900); }
        .opc-pillars-section .opc-section-head p,
        .opc-news-section .opc-section-head p,
        .opc-services-section .opc-section-head p { color: var(--ink-soft); }
        .opc-pillars-section .opc-section-label,
        .opc-news-section .opc-section-label,
        .opc-services-section .opc-section-label { color: var(--gold-d); }
        .opc-pillars-section .opc-section-label::before,
        .opc-news-section .opc-section-label::before,
        .opc-services-section .opc-section-label::before { background: var(--gold-d); }

        .opc-pillar-card, .opc-service-card {
          background: var(--paper-card);
          border: 1px solid var(--line-light);
          border-radius: 16px;
          box-shadow: var(--shadow-card);
        }
        .opc-pillar-card:hover, .opc-service-card:hover {
          background: var(--paper-card);
          border-color: rgba(212,175,55,.65);
          box-shadow: var(--shadow-card-hover);
          transform: translateY(-3px);
        }
        .opc-pillar-card h3, .opc-service-card h4 { color: var(--g-900); font-weight: 700; }
        .opc-pillar-card p, .opc-service-card p { color: var(--ink-soft); font-size: 13.5px; line-height: 1.75; }
        .opc-pillar-icon, .opc-service-icon {
          display: flex; align-items: center; justify-content: center;
          width: 48px; height: 48px; border-radius: 12px;
          background: rgba(27,77,62,.07);
          border: 1px solid rgba(27,77,62,.1);
          color: var(--g-700);
          font-size: 0;
        }
        .opc-pillar-icon { margin-bottom: 18px; }
        .opc-service-card a { color: var(--g-700); display: inline-flex; align-items: center; gap: 6px; }
        .opc-service-card a:hover { color: var(--gold-d); }
        .opc-services-section .opc-btn-ghost { border-color: rgba(27,77,62,.35); color: var(--g-700); }

        /* News on paper */
        .opc-news-section .opc-btn-ghost { border-color: rgba(27,77,62,.35); color: var(--g-700); }
        .opc-news-section .opc-btn-ghost:hover { background: rgba(27,77,62,.06); }
        .opc-news-featured, .opc-news-item, .opc-successful-event, .opc-event-comment-card {
          background: var(--paper-card);
          border: 1px solid var(--line-light);
          box-shadow: var(--shadow-card);
        }
        .opc-news-featured:hover, .opc-news-item:hover { border-color: rgba(212,175,55,.65); box-shadow: var(--shadow-card-hover); }
        .opc-news-img { color: var(--gold); }
        .opc-news-body h3, .opc-news-item h4,
        .opc-successful-event h3, .opc-event-comment-heading h3 { color: var(--g-900); }
        .opc-news-body p, .opc-successful-event p { color: var(--ink-soft); }
        .opc-news-meta, .opc-news-item p { color: #8a948d; }
        .opc-news-tag { color: var(--gold-d); font-weight: 700; }
        .opc-news-item-img { color: var(--gold); overflow: hidden; }
        .opc-news-item-img img { width: 100%; height: 100%; object-fit: cover; display: block; }
        .opc-successful-event-image { color: var(--g-700); background: rgba(27,77,62,.06); }

        /* Membership card section */
        .opc-card-feature { align-items: center; color: rgba(255,255,255,.85); }
        .opc-card-feature .icon {
          width: 36px; height: 36px; border-radius: 10px;
          background: rgba(212,175,55,.12);
          border: 1px solid rgba(212,175,55,.25);
          color: var(--gold);
        }
        .opc-card-item { border-radius: 18px; box-shadow: 0 30px 60px rgba(0,0,0,.45); }

        /* Cabinet + elections on dark */
        .opc-cabinet-president, .opc-cabinet-card, .opc-election-card {
          border-radius: 18px;
          box-shadow: 0 18px 44px rgba(0,0,0,.22);
        }
        .opc-pres-stat .num { font-family: 'Playfair Display', Georgia, serif; }
        .opc-countdown-num { font-family: 'Playfair Display', Georgia, serif; }
        .opc-candidate-chip { border-radius: 999px; }

        /* CTA + footer */
        .opc-cta-section { padding: 104px 0; }
        .opc-cta-section h2 { font-size: clamp(34px, 4.6vw, 54px); line-height: 1.12; }
        .opc-cta-section h2 span { font-style: italic; }
        .opc-footer { padding: 72px 0 30px; border-top: 1px solid rgba(212,175,55,.16); }
        .opc-footer-brand p { color: rgba(255,255,255,.55); }
        .opc-footer-col ul li a { color: rgba(255,255,255,.58); }
        .opc-footer-col ul li a:hover { color: var(--gold); }
        .opc-social-row a { color: rgba(255,255,255,.75); }
        .opc-social-row a:hover { color: var(--gold); }
        .opc-toast { display: flex; gap: 10px; align-items: flex-start; border-radius: 12px; }
        .opc-toast .opc-toast-icon { color: var(--gold); flex-shrink: 0; margin-top: 1px; }

        /* Mobile nav */
        .opc-mobile-nav a { font-family: 'Playfair Display', Georgia, serif; font-weight: 600; }
        .opc-close-btn { display: flex; align-items: center; justify-content: center; width: 42px; height: 42px; }

        @media (max-width: 1000px) {
          .opc-hero { padding: 124px 0 84px; }
          .opc-hero-copy { text-align: left; }
          .opc-hero-copy .opc-hero-sub { margin-left: 0; }
          .opc-hero-copy .opc-hero-ctas { justify-content: flex-start; }
        }
        @media (max-width: 768px) {
          .opc-mobile-menu-btn { display: flex; }
          .opc-wrap, .opc-nav { padding: 0 20px; }
          .opc-hero-content { padding: 8px 20px; }
          .opc-card-section, .opc-pillars-section, .opc-cabinet-section,
          .opc-news-section, .opc-elections-section, .opc-services-section { padding: 64px 0; }
          .opc-cta-section { padding: 76px 0; }
          .opc-pillars-grid, .opc-services-grid { gap: 14px; margin-top: 36px; }
          .opc-pillar-card, .opc-service-card { padding: 24px 22px; }
          .opc-election-card, .opc-cabinet-president { padding: 28px 24px; }
          .opc-news-body { padding: 22px; }
          .opc-toast { left: 20px; right: 20px; max-width: none; }
          .opc-brand-text .name { font-size: 15px; }
          .opc-brand-text .sub { letter-spacing: 1.4px; }
        }
        @media (max-width: 480px) {
          .opc-hero h1 { font-size: 38px; }
          .opc-hero-ctas .opc-btn, .opc-cta-section .btns .opc-btn { width: 100%; text-align: center; }
          .opc-card-item { padding: 20px; }
          .opc-footer-bottom { flex-direction: column; align-items: flex-start; }
        }

        /* ── Multi-page + animation layer ── */
        .opc-nav-links a.opc-nav-active { color: var(--gold); }
        .opc-nav-links a.opc-nav-active::after { right: 0; }
        .opc-page-enter { animation: opcPageIn .55s cubic-bezier(.22,.8,.32,1) both; }
        @keyframes opcPageIn { from { opacity: 0; transform: translateY(18px); } to { opacity: 1; transform: none; } }
        .opc-reveal { opacity: 0; transform: translateY(26px); transition: opacity .7s ease, transform .7s cubic-bezier(.22,.8,.32,1); will-change: opacity, transform; }
        .opc-reveal.opc-revealed { opacity: 1; transform: none; }
        .opc-pillar-card, .opc-service-card, .opc-news-item, .opc-news-featured { transition: transform .35s ease, box-shadow .35s ease, opacity .7s ease; }
        .opc-pillar-card:hover, .opc-service-card:hover, .opc-news-item:hover { transform: translateY(-6px); }
        .opc-hero-copy { animation: opcHeroIn .9s cubic-bezier(.22,.8,.32,1) both .1s; }
        @keyframes opcHeroIn { from { opacity: 0; transform: translateY(30px); } to { opacity: 1; transform: none; } }
        .opc-hero-glow { animation: opcGlow 7s ease-in-out infinite alternate; }
        @keyframes opcGlow { from { opacity: .55; transform: scale(1); } to { opacity: .95; transform: scale(1.12); } }
        .opc-stats-strip { background: var(--g-800); border-top: 1px solid rgba(212,175,55,.35); border-bottom: 1px solid rgba(212,175,55,.35); padding: 34px 0; }
        .opc-stats-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 20px; text-align: center; }
        .opc-stat-item .num { font-family: 'Playfair Display', Georgia, serif; font-size: 38px; font-weight: 800; color: var(--gold); line-height: 1; }
        .opc-stat-item .lbl { margin-top: 8px; font-size: 12px; letter-spacing: 1.6px; text-transform: uppercase; color: rgba(255,255,255,.72); }
        .opc-page-hero { position: relative; padding: 168px 0 84px; text-align: center; background: radial-gradient(900px 420px at 50% -10%, rgba(212,175,55,.22), transparent 60%), linear-gradient(180deg, var(--g-900), var(--g-800)); overflow: hidden; }
        .opc-page-hero h1 { font-family: 'Playfair Display', Georgia, serif; font-size: clamp(36px, 6vw, 58px); line-height: 1.08; color: var(--white); margin: 14px auto 12px; max-width: 820px; }
        .opc-page-hero p { color: rgba(255,255,255,.78); max-width: 620px; margin: 0 auto; font-size: 16px; }
        .opc-breadcrumb { font-size: 12px; letter-spacing: 1.4px; text-transform: uppercase; color: rgba(255,255,255,.6); }
        .opc-breadcrumb a { color: var(--gold); text-decoration: none; }
        .opc-breadcrumb a:hover { text-decoration: underline; }
        @media (max-width: 760px) { .opc-stats-grid { grid-template-columns: repeat(2, 1fr); } .opc-page-hero { padding: 132px 0 64px; } }
        @media (prefers-reduced-motion: reduce) {
          .opc-page-enter, .opc-hero-copy, .opc-hero-glow { animation: none; }
          .opc-reveal { opacity: 1; transform: none; transition: none; }
          .opc-honourees-track { animation: none; }
          .opc-scroll-indicator { animation: none; }
          .opc-design-root * { transition-duration: .01ms !important; }
        }
      `}</style>


      {/* ═══ HEADER ═══ */}
      <header className={`opc-header ${scrolled ? 'scrolled' : ''}`}>
        <nav className="opc-nav">
          <Link to="/" className="opc-nav-logo" aria-label="Oman Pakhtoon Community — Home" style={{ textDecoration: 'none' }}>
            <div className="opc-emblem">
              <img src={opcLogo} alt="Oman Pakhtoon Community logo" />
            </div>
            <div className="opc-brand-text">
              <div className="name">Oman Pakhtoon Community</div>
              <div className="sub">OPC · Official Portal</div>
            </div>
          </Link>
          <ul className="opc-nav-links">
            {navLink('/', 'Home', 'home')}
            {navLink('/about', 'About', 'about')}
            {navLink('/join', 'Membership', 'join')}
            {navLink('/leadership', 'Leadership', 'leadership')}
            {navLink('/elections', 'Elections', 'elections')}
            {navLink('/services', 'Services', 'services')}
            {navLink('/news', 'News', 'news')}
            {navLink('/contact', 'Contact', 'contact')}
          </ul>
          <div className="opc-nav-actions">
            <Link to="/card" className="opc-btn opc-btn-ghost">Member Card</Link>
            <Link to="/admin" className="opc-btn opc-btn-ghost">Admin</Link>
            <Link to="/membership" className="opc-btn opc-btn-gold">Join OPC</Link>
          </div>
          <button className="opc-mobile-menu-btn" onClick={() => setMobileNavOpen(true)} aria-label="Open menu" aria-expanded={mobileNavOpen}><Menu size={24} /></button>
        </nav>
      </header>

      {/* Mobile nav */}
      <div className={`opc-mobile-nav ${mobileNavOpen ? 'open' : ''}`}>
        <div className="opc-mobile-nav-head">
          <div style={{ fontSize: '16px', fontWeight: 800, color: 'var(--gold)' }}>OPC</div>
          <button className="opc-close-btn" onClick={() => setMobileNavOpen(false)} aria-label="Close menu"><X size={24} /></button>
        </div>
        <Link to="/" onClick={() => setMobileNavOpen(false)}>Home</Link>
        <Link to="/about" onClick={() => setMobileNavOpen(false)}>About</Link>
        <Link to="/join" onClick={() => setMobileNavOpen(false)}>Membership</Link>
        <Link to="/leadership" onClick={() => setMobileNavOpen(false)}>Leadership</Link>
        <Link to="/elections" onClick={() => setMobileNavOpen(false)}>Elections</Link>
        <Link to="/services" onClick={() => setMobileNavOpen(false)}>Services</Link>
        <Link to="/news" onClick={() => setMobileNavOpen(false)}>News & Events</Link>
        <Link to="/contact" onClick={() => setMobileNavOpen(false)}>Contact</Link>
        <div style={{ marginTop: '32px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <Link to="/card" className="opc-btn opc-btn-ghost" style={{ textAlign: 'center' }}>Member Card</Link>
          <Link to="/admin" className="opc-btn opc-btn-ghost" style={{ textAlign: 'center' }}>Admin</Link>
          <Link to="/membership" className="opc-btn opc-btn-gold" style={{ textAlign: 'center' }}>Join OPC</Link>
        </div>
      </div>

      <main key={page} className="opc-page-enter">
      {page !== 'home' && OPC_PAGE_META[page] && (
        <section className="opc-page-hero">
          <div className="opc-wrap">
            <div className="opc-breadcrumb"><Link to="/">Home</Link> &nbsp;/&nbsp; {OPC_PAGE_META[page][0]}</div>
            <div className="opc-section-label" style={{ justifyContent: 'center', marginTop: '18px' }}>{OPC_PAGE_META[page][0]}</div>
            <h1>{OPC_PAGE_META[page][1]}</h1>
            <p>{OPC_PAGE_META[page][2]}</p>
          </div>
        </section>
      )}

      {/* ═══ HERO ═══ */}
      {page === 'home' && (<>
      <section className="opc-hero" id="home">
        <div className="opc-hero-bg">
          <div className="opc-hero-stars"></div>
          <div className="opc-hero-glow"></div>
          {/* Khyber/Swat mountain silhouette SVG */}
          <svg className="opc-mountain-svg" viewBox="0 0 1440 400" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none">
            <path d="M0,400 L0,280 L60,260 L120,240 L180,200 L240,160 L280,140 L320,120 L360,100 L400,80 L420,70 L440,90 L480,130 L510,150 L540,120 L580,80 L620,50 L660,30 L700,20 L720,25 L740,15 L760,25 L800,60 L840,90 L870,80 L900,60 L940,40 L980,20 L1010,10 L1040,20 L1070,50 L1100,80 L1130,100 L1160,120 L1200,150 L1240,180 L1280,220 L1320,250 L1380,270 L1440,280 L1440,400 Z" fill="#d4af37"/>
            <path d="M0,400 L0,310 L80,290 L160,270 L220,250 L260,230 L300,200 L340,180 L380,160 L420,150 L460,160 L500,180 L540,190 L570,175 L600,160 L640,140 L680,120 L720,110 L760,120 L800,140 L840,160 L880,170 L920,160 L960,150 L1000,140 L1040,160 L1080,180 L1120,200 L1160,220 L1200,240 L1260,260 L1340,280 L1440,300 L1440,400 Z" fill="#1b4d3e"/>
          </svg>
        </div>
        <div className="opc-hero-content">
          <HeroLegendsCoverflow slides={heroLegends} />
          <div className="opc-hero-copy">
            <div className="opc-hero-eyebrow"><span></span> Established 2018 · Muscat, Oman <span></span></div>
            <h1>United by Roots,<em>Strengthened by Community</em></h1>
            <p className="opc-hero-sub">The official platform for over 1,000 Pakhtoons across Oman — member services, elections, welfare support, and community connection.</p>
            <div className="opc-hero-ctas">
              <Link to="/membership" className="opc-btn opc-btn-gold" style={{ padding: '14px 30px', fontSize: '15px' }}>Become a Member</Link>
              <a href="#about" onClick={(e) => { e.preventDefault(); scrollTo('about'); }} className="opc-btn opc-btn-ghost" style={{ padding: '14px 30px', fontSize: '15px' }}>Explore OPC</a>
            </div>
          </div>
        </div>
        <button type="button" className="opc-scroll-indicator" onClick={() => scrollTo('join')} aria-label="Scroll to membership" style={{ cursor: 'pointer', background: 'none', border: 'none', font: 'inherit' }}>
          <div className="arrow"></div>Scroll
        </button>
      </section>

      {/* ═══ STATS ═══ */}
      <section className="opc-stats-strip" aria-label="OPC at a glance">
        <div className="opc-wrap opc-stats-grid">
          <div className="opc-stat-item"><div className="num"><AnimatedCounter value={1000} suffix="+" /></div><div className="lbl">Registered Members</div></div>
          <div className="opc-stat-item"><div className="num"><AnimatedCounter value={2018} /></div><div className="lbl">Established in Muscat</div></div>
          <div className="opc-stat-item"><div className="num"><AnimatedCounter value={6} /></div><div className="lbl">Community Pillars</div></div>
          <div className="opc-stat-item"><div className="num"><AnimatedCounter value={4} /></div><div className="lbl">Member Services</div></div>
        </div>
      </section>
      </>)}

      {show('join') && (<>
      {/* ═══ MEMBERSHIP CARD ═══ */}
      <section className="opc-card-section" id="join">
        <div className="opc-wrap">
          <div className="opc-card-layout">
            <div className="opc-card-copy">
              <div className="opc-section-label">Membership</div>
              <h2>Your <span>OPC Card</span><br/>— your identity.</h2>
              <p>Every registered member receives a unique digital membership card with a sequential OPC ID. Your card is your proof of community, your access to welfare support, and your vote in elections.</p>
              <div className="opc-card-features">
                <div className="opc-card-feature"><div className="icon"><CreditCard size={18} /></div> Unique ID: OPC-OM-YYYY-XXXX</div>
                <div className="opc-card-feature"><div className="icon"><Vote size={18} /></div> Voting rights in all community elections</div>
                <div className="opc-card-feature"><div className="icon"><ShieldCheck size={18} /></div> Access to welfare & incident support</div>
                <div className="opc-card-feature"><div className="icon"><Smartphone size={18} /></div> Digital card, always in your pocket</div>
              </div>
              <Link to="/membership" className="opc-btn opc-btn-gold" style={{ padding: '14px 30px' }}>Register Now — It's Free</Link>
            </div>
            <div>
              <div 
                className="opc-card-item" 
                id="opcCard"
                ref={opcCardRef}
                style={{ transform: cardTransform }}
                onMouseMove={handleCardMouseMove}
                onMouseLeave={handleCardMouseLeave}
              >
                <div className="opc-card-top">
                  <div className="opc-card-emblem">
                    <img src={opcLogo} alt="Oman Pakhtoon Community logo" />
                  </div>
                  <div className="opc-card-org">
                    <div className="org-name">OPC · OMAN</div>
                    <div className="org-sub">MEMBER CARD</div>
                  </div>
                </div>
                <div className="opc-card-mid">
                  <div className="member-name">Your Name Here</div>
                  <div className="member-title">Community Member</div>
                </div>
                <div className="opc-card-bottom">
                  <div><div className="opc-member-id">OPC-OM-YYYY-XXXX</div></div>
                  <div className="opc-card-valid">Sample Card<span>Preview</span></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
      </>)}

      {show('about') && (<>
      {/* ═══ PILLARS ═══ */}
      <section className="opc-pillars-section" id="about">
        <div className="opc-wrap">
          <div className="opc-section-head">
            <div className="opc-section-label">What We Stand For</div>
            <h2>Built to serve,<br/>built to last.</h2>
            <p>OPC exists to unite Pakhtoons in Oman under shared values of brotherhood, dignity, and community service.</p>
          </div>
          <div className="opc-pillars-grid">
            <div className="opc-pillar-card">
              <div className="opc-pillar-icon"><Users size={24} /></div>
              <h3>Brotherhood</h3>
              <p>Fostering genuine connections among Pakhtoons across all governorates of Oman — Muscat, Sohar, Salalah and beyond.</p>
            </div>
            <div className="opc-pillar-card">
              <div className="opc-pillar-icon"><Scale size={24} /></div>
              <h3>Advocacy</h3>
              <p>Representing community concerns to embassies, Omani authorities, and employer organizations with one united voice.</p>
            </div>
            <div className="opc-pillar-card">
              <div className="opc-pillar-icon"><HeartHandshake size={24} /></div>
              <h3>Welfare</h3>
              <p>Emergency support, repatriation assistance, legal guidance and welfare for members and their families in times of need.</p>
            </div>
            <div className="opc-pillar-card">
              <div className="opc-pillar-icon"><Vote size={24} /></div>
              <h3>Democracy</h3>
              <p>A fully elected leadership — every cabinet member chosen by the community through transparent, fair elections.</p>
            </div>
            <div className="opc-pillar-card">
              <div className="opc-pillar-icon"><GraduationCap size={24} /></div>
              <h3>Education</h3>
              <p>Workshops, skill-sharing sessions and guidance on rights, visas, and professional growth for members in Oman.</p>
            </div>
            <div className="opc-pillar-card">
              <div className="opc-pillar-icon"><Sprout size={24} /></div>
              <h3>Culture</h3>
              <p>Celebrating Pakhtoon heritage — language, music, and traditions — keeping our roots alive while living abroad.</p>
            </div>
          </div>
        </div>
      </section>

      </>)}
      {show('leadership') && (<>
      {/* ═══ CABINET ═══ */}
      <section className="opc-cabinet-section" id="cabinet">
        <div className="opc-wrap">
          <div className="opc-section-head">
            <div className="opc-section-label">Leadership</div>
            <h2>Your elected cabinet.</h2>
          </div>

          <div className="opc-cabinet-president">
            <div>
              <div className="opc-president-info">
                <div className="role">OPC Leadership</div>
                <div className="name">Meet the Executive Cabinet</div>
                <p>Our cabinet profiles are displayed directly from the verified OPC leadership records. Only public name, position, and profile image information is shown.</p>
              </div>
            </div>
            <div className="opc-president-stats">
              <div className="opc-pres-stat"><div className="num">{cabinetMembers.length || '—'}</div><div className="lbl">Cabinet members</div></div>
              <div className="opc-pres-stat"><div className="num">OPC</div><div className="lbl">Community leadership</div></div>
            </div>
          </div>

          <div className="opc-cabinet-slider-wrap">
            {cabinetMembers.length > 0 && (
              <HeroLegendsCoverflow
                label="OPC Cabinet Members"
                ariaLabel="Cabinet members continuously moving coverflow"
                slides={cabinetMembers.map((member) => {
                  const initials = member.name
                    .split(' ')
                    .filter(Boolean)
                    .slice(0, 2)
                    .map((part) => part[0])
                    .join('')
                    .toUpperCase();
                  return {
                    id: member.id,
                    name: member.name,
                    category: member.position || 'OPC Cabinet Member',
                    honor: member.position || 'OPC Cabinet Member',
                    legacy: 'Verified OPC elected leadership profile.',
                    image: member.photo || '',
                    initials,
                  };
                })}
              />
            )}
          </div>

          {cabinetLoaded && cabinetMembers.length === 0 && (
            <p style={{ textAlign: 'center', color: 'rgba(255,255,255,.6)', marginTop: '22px' }}>
              Cabinet profiles are being prepared for publication.
            </p>
          )}
        </div>
      </section>

      </>)}
      {show('news') && (<>
      {/* ═══ NEWS ═══ */}
      <section className="opc-news-section" id="news">
        <div className="opc-wrap">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '12px' }}>
            <div className="opc-section-head">
              <div className="opc-section-label">News & Events</div>
              <h2>Latest from OPC.</h2>
            </div>
            {page !== 'news' && <Link to="/news" className="opc-btn opc-btn-ghost">View All →</Link>}
          </div>
          {publicEvents.length > 0 ? (
            <div className="opc-news-grid">
              <div className="opc-news-featured" style={{ cursor: 'default' }}>
                <div className="opc-news-img">
                  {publicEvents[0].image ? <img src={publicEvents[0].image} alt={publicEvents[0].title || 'OPC event'} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <CalendarDays size={52} strokeWidth={1.4} />}
                </div>
                <div className="opc-news-body">
                  <div className="opc-news-tag">Community Event</div>
                  <h3>{publicEvents[0].title}</h3>
                  <p>{publicEvents[0].description || 'Event information will be shared by OPC.'}</p>
                  <div className="opc-news-meta">{publicEvents[0].date || 'Date to be announced'}{publicEvents[0].venue ? ` · ${publicEvents[0].venue}` : ''}</div>
                </div>
              </div>
              <div className="opc-news-list">
                {publicEvents.slice(1, 5).map((event) => (
                  <div className="opc-news-item" key={event.id} style={{ cursor: 'default' }}>
                    <div className="opc-news-item-img">{event.image ? <img src={event.image} alt={event.title || 'OPC event'} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <CalendarDays size={26} />}</div>
                    <div><h4>{event.title}</h4><p>{event.date || 'Date to be announced'}{event.venue ? ` · ${event.venue}` : ''}</p></div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="opc-news-featured" style={{ cursor: 'default' }}>
              <div className="opc-news-img"><CalendarDays size={52} strokeWidth={1.4} /></div>
              <div className="opc-news-body"><div className="opc-news-tag">Community Events</div><h3>Upcoming OPC events</h3><p>Upcoming community events will appear here after they are published by the OPC administration team.</p></div>
            </div>
          )}

          {publicEvents.some((event) => event.successful) && <div className="opc-successful-events"><div className="opc-section-label">Successful events</div><div className="opc-successful-events-grid">{publicEvents.filter((event) => event.successful).map((event) => <article key={`successful-${event.id}`} className="opc-successful-event"><div className="opc-successful-event-image">{event.image ? <img src={event.image} alt={event.title} /> : <Camera size={30} />}</div><div><h3>{event.title}</h3><p>{event.summary || event.description || 'A successful OPC community event.'}</p></div></article>)}</div></div>}

        </div>
      </section>

      </>)}
      {show('elections') && (<>
      {/* ═══ ELECTIONS ═══ */}
      <section className="opc-elections-section" id="elections">
        <div className="opc-wrap opc-elections-inner">
          <div className="opc-section-head">
            <div className="opc-section-label">Elections</div>
            <h2>Your vote shapes<br/>our leadership.</h2>
          </div>
          <div style={{ marginTop: '40px' }}>
            <div className="opc-election-card">
              <div>
                <h3>Presidential Election</h3>
                <p>All OPC members with valid cards are eligible to vote. Elections are held digitally through this portal — the next election schedule and nomination dates will be announced by the OPC administration.</p>
                <div className="opc-candidate-row">
                  <div className="opc-candidate-chip"><div className="dot"></div>Ikram Bacha (Incumbent)</div>
                  <div className="opc-candidate-chip"><div className="dot"></div>Nominations: To Be Announced</div>
                </div>
                <div style={{ marginTop: '20px', display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                  <a href="https://wa.me/96899111870?text=Assalam-o-Alaikum%2C%20I%20want%20information%20about%20OPC%20election%20nominations." target="_blank" rel="noopener noreferrer" className="opc-btn opc-btn-gold">Ask About Nominations</a>
                  <Link to="/leadership" className="opc-btn opc-btn-ghost">View Current Leadership</Link>
                </div>
              </div>
              <div className="opc-election-countdown">
                <div className="opc-countdown-box">
                  <div className="opc-countdown-num" id="countdown">TBA</div>
                  <div className="opc-countdown-lbl">Election Date</div>
                </div>
                <div style={{ fontSize: '11px', color: 'rgba(255,255,255,.4)', marginTop: '10px' }}>
                  Next schedule<br/>to be announced
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      </>)}
      {show('services') && (<>
      {/* ═══ SERVICES / EMBASSY / WELFARE ═══ */}
      <section className="opc-services-section" id="welfare">
        <div className="opc-wrap">
          <div className="opc-section-head">
            <div className="opc-section-label">Member Services</div>
            <h2>We're here when<br/>it matters most.</h2>
          </div>
          <div className="opc-services-grid">
            <div className="opc-service-card">
              <div className="opc-service-icon"><Landmark size={24} /></div>
              <div>
                <h4>Embassy Assistance</h4>
                <p>We coordinate with the Pakistani Embassy in Muscat on visa renewals, passport issues, NICOP, and official documentation. Contact us before your appointment.</p>
                <Link to="/contact">Contact OPC for Embassy Help →</Link>
              </div>
            </div>
            <div className="opc-service-card">
              <div className="opc-service-icon"><Siren size={24} /></div>
              <div>
                <h4>Incident Reporting</h4>
                <p>Facing a workplace problem, legal issue, or emergency? Report to OPC and we will mobilize support, connect you with the right contacts, and advocate on your behalf.</p>
                <Link to="/membership?tab=report">Submit a Report (Member Login) →</Link>
              </div>
            </div>
            <div className="opc-service-card">
              <div className="opc-service-icon"><Plane size={24} /></div>
              <div>
                <h4>Repatriation Support</h4>
                <p>For members or families who need emergency repatriation to Pakistan — OPC manages logistics and can provide partial financial assistance from the welfare fund.</p>
                <Link to="/emergency">Emergency Contacts →</Link>
              </div>
            </div>
            <div className="opc-service-card">
              <div className="opc-service-icon"><Scale size={24} /></div>
              <div>
                <h4>Labour Rights & Legal Aid</h4>
                <p>Know your rights under Oman's Labour Law. OPC connects members with trusted legal advisors for employment disputes, salary issues, and contract violations.</p>
                <Link to="/contact">Ask OPC About Your Rights →</Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      </>)}
      {page === 'contact' && (
      <section className="opc-services-section" id="contact-details">
        <div className="opc-wrap">
          <div className="opc-section-head">
            <div className="opc-section-label">Contact Details</div>
            <h2>How to reach us.</h2>
          </div>
          <div className="opc-services-grid">
            <div className="opc-service-card">
              <div className="opc-service-icon"><MessageCircle size={24} /></div>
              <div>
                <h4>WhatsApp</h4>
                <p>Message the OPC team for membership, welfare and general questions.</p>
                <a href="https://wa.me/96899111870" target="_blank" rel="noopener noreferrer">+968 9911 1870 →</a>
              </div>
            </div>
            <div className="opc-service-card">
              <div className="opc-service-icon"><Mail size={24} /></div>
              <div>
                <h4>Email</h4>
                <p>Write to us for official matters and document requests.</p>
                <a href="mailto:opc.oman.official@gmail.com">opc.oman.official@gmail.com →</a>
              </div>
            </div>
            <div className="opc-service-card">
              <div className="opc-service-icon"><Siren size={24} /></div>
              <div>
                <h4>Emergency</h4>
                <p>For urgent help, see the OPC emergency hotline and Embassy contacts.</p>
                <Link to="/emergency">Emergency Contacts →</Link>
              </div>
            </div>
            <div className="opc-service-card">
              <div className="opc-service-icon"><Landmark size={24} /></div>
              <div>
                <h4>Location</h4>
                <p>Oman Pakhtoon Community is based in Muscat and serves Pakhtoons across Oman.</p>
                <Link to="/about">About OPC →</Link>
              </div>
            </div>
          </div>
        </div>
      </section>
      )}

      {/* ═══ CTA ═══ */}
      <section className="opc-cta-section" id="register">
        <div className="opc-cta-glow"></div>
        <div className="opc-wrap" style={{ position: 'relative', zIndex: 1, textAlign: 'center' }}>
          <div className="opc-section-label" style={{ justifyContent: 'center' }}>Join Today</div>
          <h2>Become part of <span>OPC</span>.</h2>
          <p>Registration is free. All Pakhtoons residing in Oman are welcome. Join over 1,000 brothers who have already registered.</p>
          <div className="btns">
            <Link to="/membership" className="opc-btn opc-btn-gold" style={{ padding: '15px 34px', fontSize: '15px' }}>
              Register for Free
            </Link>
            <a 
              href="https://wa.me/96899111870" 
              target="_blank" 
              rel="noopener noreferrer" 
              className="opc-btn opc-btn-green" 
              style={{ padding: '15px 34px', fontSize: '15px' }}
            >
              Contact on WhatsApp
            </a>
          </div>
        </div>
      </section>

      </main>

      {/* ═══ FOOTER ═══ */}
      <footer className="opc-footer" id="contact">
        <div className="opc-wrap">
          <div className="opc-footer-grid">
            <div className="opc-footer-brand">
              <div className="emblem">
                <img src={opcLogo} alt="Oman Pakhtoon Community logo" />
              </div>
              <p style={{ fontSize: '15px', fontWeight: 800, color: 'var(--white)', marginBottom: '8px' }}>Oman Pakhtoon Community</p>
              <p>Connecting Pakhtoons across Oman with pride, service, and brotherhood since 2018.</p>
              <div className="opc-social-row">
                <a href="https://wa.me/96899111870" target="_blank" rel="noopener noreferrer" title="WhatsApp" aria-label="WhatsApp"><MessageCircle size={17} /></a>
                <a href="mailto:opc.oman.official@gmail.com" title="Email" aria-label="Email OPC"><Mail size={17} /></a>
              </div>
            </div>
            <div className="opc-footer-col">
              <h5>Community</h5>
              <ul>
                <li><Link to="/about">About OPC</Link></li>
                <li><Link to="/join">Membership</Link></li>
                <li><Link to="/leadership">Leadership</Link></li>
                <li><Link to="/elections">Elections</Link></li>
                <li><Link to="/news">News & Events</Link></li>
              </ul>
            </div>
            <div className="opc-footer-col">
              <h5>Member Services</h5>
              <ul>
                <li><Link to="/membership">Register / Login</Link></li>
                <li><Link to="/services">Welfare Support</Link></li>
                <li><Link to="/services">Embassy Help</Link></li>
                <li><Link to="/services">Report Incident</Link></li>
                <li><Link to="/contact">Contact OPC</Link></li>
              </ul>
            </div>
            <div className="opc-footer-col">
              <h5>Contact</h5>
              <ul>
                <li><a href="mailto:opc.oman.official@gmail.com">Email OPC</a></li>
                <li><a href="https://wa.me/96899111870" target="_blank" rel="noopener noreferrer">WhatsApp</a></li>
                <li><a href="https://wa.me/96899111870?text=Assalam-o-Alaikum%2C%20I%20want%20to%20donate%20to%20the%20OPC%20welfare%20fund." target="_blank" rel="noopener noreferrer">Donate to Welfare</a></li>
                <li><Link to="/emergency">Emergency Contacts</Link></li>
                <li><Link to="/privacy-policy">Privacy Policy</Link></li>
              </ul>
            </div>
          </div>
          <div className="opc-footer-bottom">
            <span>© {new Date().getFullYear()} Oman Pakhtoon Community. All rights reserved.</span>
            <span>Muscat, Oman · <Link to="/privacy-policy">Privacy</Link> · <Link to="/child-safety-standards">Child Safety</Link></span>
          </div>
        </div>
      </footer>

      {/* Toast Notification */}
    </div>
  );
}
