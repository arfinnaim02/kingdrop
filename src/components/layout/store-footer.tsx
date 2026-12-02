"use client";

import Link from "next/link";
import { BRAND } from "@/lib/brand";

import {
  FormEvent,
  useState,
} from "react";

import {
  ArrowRight,
} from "lucide-react";

import {
  FaFacebookF,
  FaInstagram,
  FaEnvelope,
  FaLinkedinIn,
  FaTiktok,
  FaWhatsapp,
  FaXTwitter,
  FaYoutube,
} from "react-icons/fa6";

import {
  Logo,
} from "@/components/shared/logo";

/* =========================================================
   TYPES
   ========================================================= */

type Settings =
  Record<
    string,
    unknown
  >;

type NavCategory = {
  name: string;
  slug: string;
};

type StoreFooterProps = {
  settings: Settings;

  navCategories:
    NavCategory[];
};

/* =========================================================
   OFFICIAL STORE INFO
   ========================================================= */

const OFFICIAL_SOCIAL_LINKS: ReadonlyArray<readonly [string, string]> = [
  ["Facebook", "https://www.facebook.com/Kingdroppp"],
  ["Instagram", "https://www.instagram.com/kingdropppp"],
  ["Email", "mailto:kingdrop.support@gmail.com"],
];

/* =========================================================
   HELPERS
   ========================================================= */

function getSocialIcon(
  network: string,
) {
  const key =
    network
      .toLowerCase()
      .replace(
        /[\s_-]/g,
        "",
      );

  switch (key) {
    case "facebook":
    case "fb":
      return (
        <FaFacebookF />
      );

    case "instagram":
    case "ig":
      return (
        <FaInstagram />
      );

    case "youtube":
      return (
        <FaYoutube />
      );

    case "tiktok":
      return (
        <FaTiktok />
      );

    case "twitter":
    case "x":
    case "xtwitter":
      return (
        <FaXTwitter />
      );

    case "linkedin":
      return (
        <FaLinkedinIn />
      );

    case "whatsapp":
      return (
        <FaWhatsapp />
      );

    case "email":
      return <FaEnvelope />;

    default:
      return null;
  }
}

function formatNetworkName(
  value: string,
) {
  return value
    .replace(
      /([a-z])([A-Z])/g,
      "$1 $2",
    )
    .replace(
      /[-_]/g,
      " ",
    )
    .replace(
      /\b\w/g,
      (letter) =>
        letter.toUpperCase(),
    );
}

async function readResponse(
  response: Response,
) {
  const text =
    await response.text();

  if (!text) {
    return {};
  }

  try {
    return JSON.parse(
      text,
    ) as Record<
      string,
      unknown
    >;
  } catch {
    return {
      error:
        text.slice(
          0,
          300,
        ),
    };
  }
}

/* =========================================================
   FOOTER
   ========================================================= */

export function StoreFooter({
  navCategories,
}: StoreFooterProps) {
  const [
    email,
    setEmail,
  ] = useState("");

  const [
    message,
    setMessage,
  ] = useState("");

  const [
    submitting,
    setSubmitting,
  ] = useState(false);

  const socialLinks = OFFICIAL_SOCIAL_LINKS;

  const footerCategories =
    navCategories.slice(
      0,
      5,
    );

  /* =======================================================
     NEWSLETTER
     ======================================================= */

  async function subscribe(
    event:
      FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    const value =
      email.trim();

    if (!value) {
      return;
    }

    setSubmitting(true);
    setMessage("");

    try {
      const response =
        await fetch(
          "/api/newsletter",
          {
            method:
              "POST",

            headers: {
              "content-type":
                "application/json",
            },

            body:
              JSON.stringify({
                email:
                  value,
              }),
          },
        );

      const result =
        await readResponse(
          response,
        );

      if (!response.ok) {
        setMessage(
          String(
            result.error ??
              "Unable to subscribe.",
          ),
        );

        return;
      }

      setMessage(
        String(
          result.message ??
            "You’re on the list.",
        ),
      );

      setEmail("");
    } catch {
      setMessage(
        "Unable to subscribe right now.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <footer className="store-footer">
      <div className="container store-footer-main">
        {/* =================================================
            BRAND + CONTACT
            ================================================= */}
        <div className="store-footer-brand">
          <div className="store-footer-logo">
            <Logo />
          </div>

          <p className="store-footer-description">
            Considered essentials,
            contemporary fits and
            confident everyday style.
          </p>

          <span className="store-footer-brand-line">
            {BRAND.tagline}
          </span>

          <address className="mt-5 not-italic text-sm leading-7 text-white/70">
            <p>Mirpur 2, Dhaka 1216</p>
            <p>
              <a href="tel:+8801833672590" className="hover:text-white">
                +880 1833-672590
              </a>
            </p>
            <p>
              <a
                href="mailto:kingdrop.support@gmail.com"
                className="break-all hover:text-white"
              >
                kingdrop.support@gmail.com
              </a>
            </p>
          </address>
        </div>

        {/* =================================================
            SHOP
            ================================================= */}

        <nav
          className="store-footer-column store-footer-shop"
          aria-label="Footer shop navigation"
        >
          <span className="store-footer-column-title">
            Shop
          </span>

          <Link href="/shop?sort=newest">
            New Arrivals
          </Link>

          {footerCategories.map(
            (
              category,
            ) => (
              <Link
                key={
                  category.slug
                }
                href={`/shop?category=${category.slug}`}
              >
                {
                  category.name
                }
              </Link>
            ),
          )}

          <Link href="/categories">
            All Categories
          </Link>
        </nav>

        {/* =================================================
            CUSTOMER
            ================================================= */}

        <nav
          className="store-footer-column store-footer-customer"
          aria-label="Footer customer navigation"
        >
          <span className="store-footer-column-title">
            Customer
          </span>

          <Link href="/account">
            My Account
          </Link>

          <Link href="/account/orders">
            My Orders
          </Link>

          <Link href="/track-order">
            Track Order
          </Link>

          <Link href="/cart">
            Shopping Bag
          </Link>

          <Link href="/shop">
            Shop All
          </Link>

          <Link href="/blog">
            Blog
          </Link>

          <Link href="/privacy-policy">
            Privacy Policy
          </Link>

          <Link href="/terms">
            Terms & Conditions
          </Link>
        </nav>

        {/* =================================================
            NEWSLETTER + SOCIAL
            ================================================= */}

        <div className="store-footer-newsletter store-footer-connect">
          <span className="store-footer-newsletter-eyebrow">
            The KINGDROPP Edit
          </span>

          <h3>
            Stay In Style.
          </h3>

          <p>
            New arrivals, curated essentials
            and updates from KINGDROPP.
          </p>

          <form
            className="store-footer-form"
            onSubmit={
              subscribe
            }
          >
            <input
              type="email"
              required
              aria-label="Email address"
              placeholder="Enter your email"
              value={
                email
              }
              disabled={
                submitting
              }
              onChange={(
                event,
              ) =>
                setEmail(
                  event.target
                    .value,
                )
              }
            />

            <button
              type="submit"
              aria-label="Subscribe to newsletter"
              disabled={
                submitting
              }
            >
              <ArrowRight
                size={
                  16
                }
                strokeWidth={
                  1.8
                }
              />
            </button>
          </form>

          {message ? (
            <small className="store-footer-message">
              {message}
            </small>
          ) : null}

          {socialLinks.length > 0 ? (
          <div className="store-footer-social-block">
            <span className="store-footer-social-label">
              Follow Us
            </span>

            <div className="store-footer-social-icons">
              {socialLinks.map(
                ([
                  network,
                  href,
                ]) => {
                  const icon =
                    getSocialIcon(
                      network,
                    );

                  if (!icon) {
                    return null;
                  }

                  return (
                    <a
                      key={
                        network
                      }
                      href={
                        href
                      }
                      target={href.startsWith("mailto:") ? undefined : "_blank"}
                      rel={href.startsWith("mailto:") ? undefined : "noopener noreferrer"}
                      aria-label={
                        formatNetworkName(
                          network,
                        )
                      }
                      title={
                        formatNetworkName(
                          network,
                        )
                      }
                    >
                      {icon}
                    </a>
                  );
                },
              )}
            </div>
          </div>
          ) : null}
        </div>
      </div>

      {/* =====================================================
          FINAL BRAND CREDIT
          ===================================================== */}

      <div className="store-footer-credit">
        <div className="container">
          <span>
            © {new Date().getFullYear()} {BRAND.name}.
            All rights reserved.
          </span>
        </div>
      </div>
    </footer>
  );
}