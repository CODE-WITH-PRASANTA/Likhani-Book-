import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { FiPhoneCall, FiMail, FiClock, FiMapPin, FiSend, FiChevronRight } from "react-icons/fi";
import { FaFacebookF, FaInstagram, FaYoutube, FaWhatsapp } from "react-icons/fa";
import API from "../../api/axios";
import "./Footer.css";

const LOGO_IMG =
  "https://pub-5e3b0c1d71d241058b9353d8686f5b63.r2.dev/assets/booklogo.webp";

const toCategoryLink = (name) => ({
  label: name,
  href: `/shop?category=${encodeURIComponent(name)}`,
});

const DEFAULT_CATEGORIES = [
  "Fiction",
  "History & Philosophy",
  "Self-Help & Wellness",
  "Business & Finance",
  "Fiction & Literature",
  "Science & Technology",
].map(toCategoryLink);

const CUSTOMER_LINKS = [
  { label: "My Orders", href: "/cart" },
  { label: "Article", href: "/article" },
  { label: "Contact Us", href: "/contact" },
  { label: "Privacy Policy", href: "/privacy-policy" },
  { label: "Refund Policy", href: "/refund-policy" },
];

// Replace the YouTube, Instagram and Facebook links with your real page URLs
const SOCIAL_LINKS = [
  { name: "youtube", label: "YouTube", href: "https://www.youtube.com/", Icon: FaYoutube },
  { name: "instagram", label: "Instagram", href: "https://www.instagram.com/", Icon: FaInstagram },
  { name: "facebook", label: "Facebook", href: "https://www.facebook.com/", Icon: FaFacebookF },
  { name: "whatsapp", label: "WhatsApp", href: "https://wa.me/919692075298", Icon: FaWhatsapp },
];

const CONTACTS = [
  { label: "Call Us", value: "+91 9692075298", href: "tel:+919692075298", Icon: FiPhoneCall },
  { label: "Make a Quote", value: "publicationlekhani@gmail.com", href: "mailto:publicationlekhani@gmail.com", Icon: FiMail },
  { label: "Opening Hours", value: "Sun - Fri: 9 AM - 6 PM", Icon: FiClock },
  { label: "Location", value: "Srikoruan Near Indoor Stadium, Gopalpur, Katak, Odisha.", Icon: FiMapPin },
];

const scrollToTop = () => window.scrollTo({ top: 0, behavior: "smooth" });

const renderLinks = (links) =>
  links.map((item) => (
    <li key={item.label}>
      <Link to={item.href} onClick={scrollToTop} className="Footer-link">
        <FiChevronRight className="Footer-link-arrow" />
        <span>{item.label}</span>
      </Link>
    </li>
  ));

const Footer = () => {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [categoryLinks, setCategoryLinks] = useState(DEFAULT_CATEGORIES);

  // Fetch top-selling categories (max 6)
  useEffect(() => {
    let isMounted = true;

    const fetchCategories = async () => {
      try {
        let rawCats = [];
        try {
          const res = await API.get("/categories/top-selling");
          if (res.data?.success && Array.isArray(res.data.data)) {
            rawCats = res.data.data;
          }
        } catch {
          const fallback = await API.get("/categories");
          rawCats = fallback.data?.data || fallback.data || [];
        }

        if (!Array.isArray(rawCats) || !isMounted) return;

        const names = rawCats
          .map((c) => (c?.title || c?.name || "").trim())
          .filter((name) => name && name.toLowerCase() !== "category");

        const unique = [...new Set(names)].slice(0, 6);
        if (unique.length) setCategoryLinks(unique.map(toCategoryLink));
      } catch (err) {
        console.warn("[Footer] Could not fetch categories:", err.message);
      }
    };

    fetchCategories();
    return () => {
      isMounted = false;
    };
  }, []);

  const handleSubscribe = (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    // TODO: send the email to your newsletter API here
    setMessage(`Subscribed successfully with: ${email}`);
    setEmail("");
  };

  return (
    <footer className="Footer">
      <div className="Footer-container">
        <div className="Footer-contact-bar">
          {CONTACTS.map(({ label, value, href, Icon }) => (
            <div className="Footer-contact-item" key={label}>
              <span className="Footer-contact-icon">
                <Icon />
              </span>
              <div className="Footer-contact-text">
                <span className="Footer-contact-label">{label}</span>
                {href ? (
                  <a className="Footer-contact-value" href={href}>{value}</a>
                ) : (
                  <span className="Footer-contact-value">{value}</span>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="Footer-grid">
          <div className="Footer-brand">
            <Link to="/" className="Footer-brand-header" onClick={scrollToTop} aria-label="Lekhani Home">
              <img
                src={LOGO_IMG}
                alt="Lekhani emblem"
                className="Footer-logo"
                onError={(e) => (e.currentTarget.style.display = "none")}
              />
              <span className="Footer-brand-copy">
                <span className="Footer-brand-name">Lekhani</span>
                <span className="Footer-brand-tagline">Books for a better tomorrow</span>
              </span>
            </Link>

            <p className="Footer-text">
              Discover books by renowned Odia authors and celebrate the rich
              literary heritage of Odisha.
            </p>

            <div className="Footer-social">
              {SOCIAL_LINKS.map(({ name, label, href, Icon }) => (
                <a
                  key={name}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  title={label}
                  className={`Footer-social-icon Footer-social-${name}`}
                >
                  <Icon />
                </a>
              ))}
            </div>
          </div>

          <nav className="Footer-col" aria-label="Customer support">
            <h3 className="Footer-title">Customer Support</h3>
            <ul className="Footer-links">{renderLinks(CUSTOMER_LINKS)}</ul>
          </nav>

          <nav className="Footer-col" aria-label="Categories">
            <h3 className="Footer-title">Categories</h3>
            <ul className="Footer-links">{renderLinks(categoryLinks)}</ul>
          </nav>

          <div className="Footer-newsletter">
            <h3 className="Footer-title">Newsletter</h3>
            <p className="Footer-text">
              Get the latest book releases and updates in your inbox every week.
            </p>
            <form className="Footer-form" onSubmit={handleSubscribe}>
              <input
                type="email"
                className="Footer-input"
                placeholder="Enter email address"
                aria-label="Email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              <button type="submit" className="Footer-button">
                Subscribe <FiSend />
              </button>
            </form>
            <p className="Footer-message" role="status">{message}</p>
          </div>
        </div>
      </div>

      <div className="Footer-bottom">
        <div className="Footer-bottom-content">
          <p className="Footer-copyright">
            &copy; {new Date().getFullYear()} All Rights Reserved by{" "}
            <a href="https://prwebstock.com/" target="_blank" rel="noopener noreferrer">
              PR WEBSTOCK
            </a>
          </p>
          <nav className="Footer-policies" aria-label="Legal policies">
            <Link to="/terms-and-conditions" onClick={scrollToTop}>Terms &amp; Conditions</Link>
            <Link to="/privacy-policy" onClick={scrollToTop}>Privacy Policy</Link>
            <Link to="/refund-policy" onClick={scrollToTop}>Refund Policy</Link>
          </nav>
        </div>
      </div>
    </footer>
  );
};

export default Footer;  