import React, { useRef, useEffect, useCallback } from 'react';
import {
  FaArrowRight,
  FaStar,
  FaBookOpen,
  FaPenNib,
  FaLandmark,
  FaShieldAlt,
  FaChalkboardTeacher,
  FaSchool,
  FaGraduationCap,
  FaLightbulb,
} from 'react-icons/fa';
import bookStackImg from "../../assets/Bookhome.webp";
import readerGirlImg from "../../assets/homepage.png";
import './HeroSection.css';

const TOPICS = [
  { icon: FaBookOpen, title: 'Novels & Fiction', text: 'Odia, Hindi, English classics, stories and poetry' },
  { icon: FaPenNib, title: 'Odia Authors', text: 'Celebrate the literary heritage of Odisha' },
  { icon: FaLandmark, title: 'OPSC · OSSC · OSSSC', text: 'Study materials for state competitive exams' },
  { icon: FaShieldAlt, title: 'Odisha Police & SI', text: 'Preparation books and question banks' },
  { icon: FaChalkboardTeacher, title: 'OTET · B.Ed · CT', text: 'Teaching and entrance exam preparation' },
  { icon: FaSchool, title: 'OAVS & Adarsha', text: 'School entrance exam books' },
  { icon: FaGraduationCap, title: 'School & College', text: 'Textbooks, reference books and guides' },
  { icon: FaLightbulb, title: 'GK & Current Affairs', text: 'General knowledge and practice sets' },
];

const HeroSection = () => {
  const visualRef = useRef(null);
  const frameRef = useRef(null);
  const targetTilt = useRef({ x: 0, y: 0 });
  const currentTilt = useRef({ x: 0, y: 0 });

  // Smoothly animate the 3D tilt / orbit rotation / multi-layer parallax toward
  // the mouse target every frame — this is what gives the visual its depth ("4D") feel.
  const animate = useCallback(() => {
    const el = visualRef.current;
    if (el) {
      const ease = 0.08;
      currentTilt.current.x += (targetTilt.current.x - currentTilt.current.x) * ease;
      currentTilt.current.y += (targetTilt.current.y - currentTilt.current.y) * ease;

      const { x, y } = currentTilt.current;
      el.style.setProperty('--tiltX', `${x.toFixed(2)}deg`);
      el.style.setProperty('--tiltY', `${y.toFixed(2)}deg`);
      el.style.setProperty('--orbitSpin', `${(x * 3.2).toFixed(2)}deg`);
      el.style.setProperty('--parallaxX', `${(y * -1.6).toFixed(2)}px`);
      el.style.setProperty('--parallaxY', `${(x * 1.6).toFixed(2)}px`);
    }
    frameRef.current = requestAnimationFrame(animate);
  }, []);

  useEffect(() => {
    const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mql.matches) return undefined;

    frameRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frameRef.current);
  }, [animate]);

  const handleMouseMove = (e) => {
    const el = visualRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    targetTilt.current = { x: px * 16, y: py * -16 };
  };

  const handleMouseLeave = () => {
    targetTilt.current = { x: 0, y: 0 };
  };

  return (
    <section className="hero-section">
      <span className="hero-section__grain" aria-hidden="true" />
      <span className="hero-section__frame" aria-hidden="true" />

      <div className="hero-section__decor" aria-hidden="true">
        <span className="hero-section__dots hero-section__dots--top" />
        <span className="hero-section__dots hero-section__dots--bottom" />
        <span className="hero-section__glow hero-section__glow--one" />
        <span className="hero-section__glow hero-section__glow--two" />
      </div>

      <div className="hero-section__container">
        <div className="hero-section__content">
          <div className="hero-section__eyebrow-row">
            <span className="hero-section__eyebrow-line" />
            <p className="hero-section__eyebrow">
              Welcome to Lekhani.com · Up to 30% off this week
            </p>
          </div>

          <h1 className="hero-section__title">
            Your complete
            <br />
            book destination
          </h1>

          <p className="hero-section__subtitle">
            An online bookstore with books across languages, subjects and
            genres — from Odia, Hindi and English novels to exam preparation
            and school essentials.
          </p>

          <p className="hero-section__heritage">
            A sub-brand of <strong>Bishal Book Store</strong>, College Square,
            Cuttack — serving readers since <strong>2005</strong>.
          </p>

          <div className="hero-section__actions">
            <button type="button" className="hero-section__cta">
              <span className="hero-section__cta-label">Shop Now</span>
              <FaArrowRight className="hero-section__cta-icon" />
            </button>
            <a href="#catalog" className="hero-section__ghost-link">
              Browse Catalog
            </a>
          </div>

          <ul className="hero-section__stats">
            <li>
              <span className="hero-section__stat-num">2005</span>
              <span className="hero-section__stat-label">Trusted since</span>
            </li>
            <li>
              <span className="hero-section__stat-num">All</span>
              <span className="hero-section__stat-label">Languages &amp; subjects</span>
            </li>
            <li>
              <span className="hero-section__stat-num">Exam</span>
              <span className="hero-section__stat-label">Prep specialists</span>
            </li>
          </ul>
        </div>

        <div
          className="hero-section__visual"
          ref={visualRef}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
        >
          <span className="hero-section__ring hero-section__ring--outer" aria-hidden="true">
            <span className="hero-section__ring-dot" />
          </span>
          <span className="hero-section__ring hero-section__ring--inner" aria-hidden="true" />
          <span className="hero-section__blob" aria-hidden="true">
            <span className="hero-section__blob-sheen" />
          </span>

          <div className="hero-section__figure">
            <img
              src={readerGirlImg}
              alt="Reader holding an open book"
              className="hero-section__figure-img"
              loading="eager"
            />
          </div>

          <div className="hero-section__stack" aria-hidden="false">
            <img
              src={bookStackImg}
              alt="Stack of colorful books"
              className="hero-section__stack-img"
              loading="lazy"
            />
          </div>

          <div className="hero-section__chip">
            <span className="hero-section__chip-stars">
              5 <FaStar />
            </span>
            <span className="hero-section__chip-divider" />
            <span className="hero-section__chip-text">12k+ happy readers</span>
          </div>

          <span className="hero-section__spark hero-section__spark--one" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path
                d="M12 2L13.6 9.4L21 11L13.6 12.6L12 20L10.4 12.6L3 11L10.4 9.4L12 2Z"
                fill="currentColor"
              />
            </svg>
          </span>

          <span className="hero-section__plane" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path
                d="M21 4L3 11.5L10.5 13.5M21 4L15.5 21L10.5 13.5M21 4L10.5 13.5"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span className="hero-section__plane-trail" />
          </span>
        </div>
      </div>

      <div className="hero-section__topics-wrap">
        <p className="hero-section__topics-heading">
          Find the right book for every learning need
        </p>
        <ul className="hero-section__topics">
          {TOPICS.map(({ icon: Icon, title, text }) => (
            <li className="hero-section__topic" key={title}>
              <span className="hero-section__topic-icon" aria-hidden="true">
                <Icon />
              </span>
              <span className="hero-section__topic-body">
                <span className="hero-section__topic-title">{title}</span>
                <span className="hero-section__topic-text">{text}</span>
              </span>
            </li>
          ))}
        </ul>

        <div className="hero-section__banner">
          <p className="hero-section__banner-main">
            Every Book Has a Story. Every Reader Has a Dream.
          </p>
          <p className="hero-section__banner-sub">
            Read More. Learn More. Achieve More!
          </p>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;