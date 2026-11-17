"use client";

import { useId } from "react";
import { AssistantMark } from "@/features/assistant/ui/assistant-mark";
import type { AgentPersona } from "../types/agent";

// The sales agent's faces, from workspace/design/temi-avatars: African,
// head only, no frame or shadow, upright. Two styles (Tyler, 2026-11-17):
// colour where the agent talks (the Try chat, later the storefront), line
// drawings in small admin places (the persona picker, the sidebar). The
// "Assistant" persona is the AI Assistant's own mark.

type FaceProps = { size: number; className?: string };

/** Gradient and filter ids, unique per face on the page. */
function useSvgId(prefix: string) {
  // useId can hold characters that break url(#…) references.
  return `${prefix}${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
}

/** The woman, in colour: gele with an Ankara pattern, coral beads. */
function WomanColour({ size, className }: FaceProps) {
  const p = useSvgId("wo");
  return (
    <svg
      viewBox="0 0 120 120"
      width={size}
      height={size}
      aria-hidden
      className={className}
    >
      <defs>
        <radialGradient id={`${p}wb-skin`} cx="0.4" cy="0.3" r="0.82">
          <stop offset="0" stopColor="#bb7c4e" />
          <stop offset="0.5" stopColor="#8f5633" />
          <stop offset="1" stopColor="#683a1f" />
        </radialGradient>
        <linearGradient id={`${p}wb-gele`} x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0" stopColor="#ffd675" />
          <stop offset="0.55" stopColor="#e99d31" />
          <stop offset="1" stopColor="#b56d1a" />
        </linearGradient>
        <linearGradient id={`${p}wb-gele-crown`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffdd85" />
          <stop offset="0.6" stopColor="#eda43a" />
          <stop offset="1" stopColor="#bf761f" />
        </linearGradient>
        <radialGradient id={`${p}wb-iris`} cx="0.4" cy="0.35" r="0.7">
          <stop offset="0" stopColor="#6b4430" />
          <stop offset="1" stopColor="#1a100a" />
        </radialGradient>
        <linearGradient id={`${p}wb-lip`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8a3534" />
          <stop offset="1" stopColor="#5c1f22" />
        </linearGradient>
        <radialGradient id={`${p}wb-blush`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#d9735c" stopOpacity="0.5" />
          <stop offset="1" stopColor="#d9735c" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${p}wb-coral`} cx="0.35" cy="0.3" r="0.75">
          <stop offset="0" stopColor="#ff9a7a" />
          <stop offset="0.55" stopColor="#d4452e" />
          <stop offset="1" stopColor="#8c2213" />
        </radialGradient>
        <radialGradient id={`${p}wb-gold`} cx="0.35" cy="0.3" r="0.72">
          <stop offset="0" stopColor="#fff6cf" />
          <stop offset="0.5" stopColor="#e8b23f" />
          <stop offset="1" stopColor="#9c6a10" />
        </radialGradient>
        <radialGradient id={`${p}wb-ear`} cx="0.45" cy="0.35" r="0.8">
          <stop offset="0" stopColor="#9c6039" />
          <stop offset="1" stopColor="#5e331b" />
        </radialGradient>
        <filter
          id={`${p}wb-glow`}
          x="-100%"
          y="-100%"
          width="300%"
          height="300%"
        >
          <feGaussianBlur stdDeviation="1.6" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <filter id={`${p}wb-lift`} x="-25%" y="-25%" width="150%" height="150%">
          <feDropShadow
            dx="0"
            dy="1.6"
            stdDeviation="1.8"
            floodColor="#2a160b"
            floodOpacity="0.3"
          />
        </filter>
      </defs>
      <g>
        <g transform="translate(60 67) scale(1.22) translate(-61 -51)">
          <ellipse
            cx="40.5"
            cy="61"
            rx="3.8"
            ry="6.2"
            fill={`url(#${p}wb-ear)`}
          />
          <ellipse
            cx="79.5"
            cy="61"
            rx="3.8"
            ry="6.2"
            fill={`url(#${p}wb-ear)`}
          />
          <path
            d="M60 35.8 C71.8 35.8 79.8 44.5 79.8 55.5 C79.8 61.5 78.6 66.5 76.2 70.8 C73 76.2 66.8 82.4 60 82.4 C53.2 82.4 47 76.2 43.8 70.8 C41.4 66.5 40.2 61.5 40.2 55.5 C40.2 44.5 48.2 35.8 60 35.8 Z"
            fill={`url(#${p}wb-skin)`}
            filter={`url(#${p}wb-lift)`}
          />
          <ellipse
            cx="53"
            cy="49"
            rx="9"
            ry="5"
            fill="#ffffff"
            opacity="0.07"
          />
          <path
            d="M40 51.5 C46 46 53 44 60 44 C67 44 74 46 80.5 51 C74 48 67 46.5 60 46.5 C53 46.5 46 48.5 40 51.5 Z"
            fill="#3e2010"
            opacity="0.3"
          />
          <path
            d="M38.5 53 C36 35 47 24 61 24 C76 24 86 35 81.5 52 C75 45 67 42.5 60 42.5 C52 42.5 44.5 45.5 38.5 53 Z"
            fill={`url(#${p}wb-gele)`}
            filter={`url(#${p}wb-lift)`}
          />
          <path
            d="M57 26 C60 11 79 7 89 17.5 C94 23.5 91 32 84.5 36 C79.5 28 69.5 25 57 26 Z"
            fill={`url(#${p}wb-gele-crown)`}
            filter={`url(#${p}wb-lift)`}
          />
          <path
            d="M43 39.5 C52 33.5 70 32.5 79 39"
            fill="none"
            stroke="#a9631a"
            strokeWidth="1.3"
            strokeLinecap="round"
            opacity="0.7"
          />
          <path
            d="M41 46 C50 39.5 70 38.5 80 45"
            fill="none"
            stroke="#a9631a"
            strokeWidth="1.1"
            strokeLinecap="round"
            opacity="0.55"
          />
          <path
            d="M62 24.5 C70 17.5 80 16.5 86.5 21.5"
            fill="none"
            stroke="#a9631a"
            strokeWidth="1.2"
            strokeLinecap="round"
            opacity="0.6"
          />
          <path
            d="M46 34 C52 29.5 60 28 66 28.5"
            fill="none"
            stroke="#fff4d6"
            strokeWidth="2.2"
            strokeLinecap="round"
            opacity="0.55"
          />
          <path
            d="M66 15.5 C72 11.5 79 11 84 14"
            fill="none"
            stroke="#fff4d6"
            strokeWidth="2"
            strokeLinecap="round"
            opacity="0.55"
          />
          <path
            d="M43.5 44.2 L46.5 41.4 L49.5 44 L52.5 41.2 L55.5 43.6 L58.5 41 L61.5 43.4 L64.5 41 L67.5 43.6 L70.5 41.2 L73.5 44 L76.5 41.5 L79 44"
            fill="none"
            stroke="#2c3f8f"
            strokeWidth="1.1"
            strokeLinejoin="round"
            opacity="0.85"
          />
          <g fill="#2c3f8f" opacity="0.85">
            <circle cx="48" cy="35.5" r="1" />
            <circle cx="54" cy="33" r="1" />
            <circle cx="60" cy="32" r="1" />
            <circle cx="66" cy="32.3" r="1" />
            <circle cx="72" cy="33.8" r="1" />
            <circle cx="70" cy="20.5" r="1" />
            <circle cx="76" cy="18.6" r="1" />
            <circle cx="82" cy="19.6" r="1" />
            <circle cx="85.5" cy="25" r="1" />
          </g>
          <circle cx="40.5" cy="67.4" r="1.2" fill={`url(#${p}wb-gold)`} />
          <circle cx="40.5" cy="70" r="1.8" fill={`url(#${p}wb-coral)`} />
          <circle cx="40.5" cy="73.4" r="1.7" fill={`url(#${p}wb-coral)`} />
          <circle cx="40.5" cy="76.6" r="1.5" fill={`url(#${p}wb-coral)`} />
          <circle cx="79.5" cy="67.4" r="1.2" fill={`url(#${p}wb-gold)`} />
          <circle cx="79.5" cy="70" r="1.8" fill={`url(#${p}wb-coral)`} />
          <circle cx="79.5" cy="73.4" r="1.7" fill={`url(#${p}wb-coral)`} />
          <circle cx="79.5" cy="76.6" r="1.5" fill={`url(#${p}wb-coral)`} />
          <path
            d="M48.8 51.3 Q53 48.8 57.2 51"
            fill="none"
            stroke="#1d120b"
            strokeWidth="1.9"
            strokeLinecap="round"
          />
          <path
            d="M62.8 51 Q67 48.8 71.2 51.3"
            fill="none"
            stroke="#1d120b"
            strokeWidth="1.9"
            strokeLinecap="round"
          />
          <ellipse cx="53" cy="57.2" rx="3.9" ry="4.2" fill="#fbf7f2" />
          <ellipse cx="67" cy="57.2" rx="3.9" ry="4.2" fill="#fbf7f2" />
          <circle cx="53.3" cy="57.6" r="2.75" fill={`url(#${p}wb-iris)`} />
          <circle cx="67.3" cy="57.6" r="2.75" fill={`url(#${p}wb-iris)`} />
          <circle cx="54.1" cy="56.6" r="1.05" fill="#9fe6ff" />
          <circle cx="68.1" cy="56.6" r="1.05" fill="#9fe6ff" />
          <path
            d="M49.5 56.3 Q53 53 56.5 56.3"
            fill="none"
            stroke="#1d120b"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
          <path
            d="M63.5 56.3 Q67 53 70.5 56.3"
            fill="none"
            stroke="#1d120b"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
          <ellipse
            cx="60.6"
            cy="61"
            rx="1.1"
            ry="3"
            fill="#ffffff"
            opacity="0.13"
          />
          <path
            d="M57.3 64.6 Q60 67.2 62.7 64.6"
            fill="none"
            stroke="#55301a"
            strokeWidth="1.3"
            strokeLinecap="round"
          />
          <ellipse
            cx="48.3"
            cy="65.2"
            rx="4.4"
            ry="3.2"
            fill={`url(#${p}wb-blush)`}
          />
          <ellipse
            cx="71.7"
            cy="65.2"
            rx="4.4"
            ry="3.2"
            fill={`url(#${p}wb-blush)`}
          />
          <path
            d="M53.5 69.8 Q60 76.5 66.5 69.8 Q60 72.3 53.5 69.8 Z"
            fill={`url(#${p}wb-lip)`}
          />
          <path
            d="M57 72.6 Q60 73.6 63 72.6"
            fill="none"
            stroke="#ffffff"
            strokeWidth="0.9"
            strokeLinecap="round"
            opacity="0.28"
          />
        </g>
      </g>
    </svg>
  );
}

/** The man, in colour: clean-shaven, a low cut with a side part. */
function ManColour({ size, className }: FaceProps) {
  const p = useSvgId("ma");
  return (
    <svg
      viewBox="0 0 120 120"
      width={size}
      height={size}
      aria-hidden
      className={className}
    >
      <defs>
        <radialGradient id={`${p}mb-skin`} cx="0.4" cy="0.3" r="0.82">
          <stop offset="0" stopColor="#9a5f3c" />
          <stop offset="0.5" stopColor="#6c3c22" />
          <stop offset="1" stopColor="#4a2614" />
        </radialGradient>
        <linearGradient id={`${p}mb-hair`} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0" stopColor="#3b2a22" />
          <stop offset="1" stopColor="#0f0907" />
        </linearGradient>
        <radialGradient id={`${p}mb-iris`} cx="0.4" cy="0.35" r="0.7">
          <stop offset="0" stopColor="#5c3a28" />
          <stop offset="1" stopColor="#140c07" />
        </radialGradient>
        <radialGradient id={`${p}mb-ear`} cx="0.45" cy="0.35" r="0.8">
          <stop offset="0" stopColor="#7c4a2c" />
          <stop offset="1" stopColor="#432211" />
        </radialGradient>
        <filter
          id={`${p}mb-glow`}
          x="-100%"
          y="-100%"
          width="300%"
          height="300%"
        >
          <feGaussianBlur stdDeviation="1.6" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <filter id={`${p}mb-lift`} x="-25%" y="-25%" width="150%" height="150%">
          <feDropShadow
            dx="0"
            dy="1.6"
            stdDeviation="1.8"
            floodColor="#1c0e06"
            floodOpacity="0.32"
          />
        </filter>
      </defs>
      <g>
        <g transform="translate(60 63) scale(1.24) translate(-60 -56)">
          <ellipse
            cx="40.5"
            cy="58"
            rx="3.8"
            ry="6.2"
            fill={`url(#${p}mb-ear)`}
          />
          <ellipse
            cx="79.5"
            cy="58"
            rx="3.8"
            ry="6.2"
            fill={`url(#${p}mb-ear)`}
          />
          <path
            d="M60 34.4 C71.8 34.4 79.8 43.5 79.8 54.5 C79.8 60.5 78.6 65.5 76.4 69.8 C73.6 75.4 68.6 80.8 63.4 82.1 C62.3 82.4 61.2 82.5 60 82.5 C58.8 82.5 57.7 82.4 56.6 82.1 C51.4 80.8 46.4 75.4 43.6 69.8 C41.4 65.5 40.2 60.5 40.2 54.5 C40.2 43.5 48.2 34.4 60 34.4 Z"
            fill={`url(#${p}mb-skin)`}
            filter={`url(#${p}mb-lift)`}
          />
          <ellipse
            cx="53"
            cy="47"
            rx="8.5"
            ry="4.5"
            fill="#ffffff"
            opacity="0.07"
          />
          <path
            d="M40.5 52 C39 35 49 27 60 27 C72 27 82 35 79.5 52 C77 44 70 40.5 60 40.5 C50 40.5 43 44 40.5 52 Z"
            fill={`url(#${p}mb-hair)`}
            filter={`url(#${p}mb-lift)`}
          />
          <path
            d="M47 34.5 C52 30.5 58 29.5 64 30"
            fill="none"
            stroke="#7a6255"
            strokeWidth="2"
            strokeLinecap="round"
            opacity="0.45"
          />
          <path
            d="M66.5 29.5 Q69.5 34.5 71 41.5"
            fill="none"
            stroke="#6b5a50"
            strokeWidth="1.1"
            strokeLinecap="round"
            opacity="0.8"
          />
          <path
            d="M48.3 49.8 Q53 47.2 57.6 49.3"
            fill="none"
            stroke="#120b07"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <path
            d="M62.4 49.3 Q67 47.2 71.7 49.8"
            fill="none"
            stroke="#120b07"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <ellipse cx="53" cy="55.7" rx="3.9" ry="4.1" fill="#f9f5f0" />
          <ellipse cx="67" cy="55.7" rx="3.9" ry="4.1" fill="#f9f5f0" />
          <circle cx="53.3" cy="56.1" r="2.75" fill={`url(#${p}mb-iris)`} />
          <circle cx="67.3" cy="56.1" r="2.75" fill={`url(#${p}mb-iris)`} />
          <circle cx="54.1" cy="55.1" r="1.05" fill="#9fe6ff" />
          <circle cx="68.1" cy="55.1" r="1.05" fill="#9fe6ff" />
          <path
            d="M49.5 54.8 Q53 51.6 56.5 54.8"
            fill="none"
            stroke="#120b07"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
          <path
            d="M63.5 54.8 Q67 51.6 70.5 54.8"
            fill="none"
            stroke="#120b07"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
          <ellipse
            cx="60.6"
            cy="59.5"
            rx="1.1"
            ry="3"
            fill="#ffffff"
            opacity="0.12"
          />
          <path
            d="M57.2 62.8 Q60 65.4 62.8 62.8"
            fill="none"
            stroke="#3a1d0e"
            strokeWidth="1.3"
            strokeLinecap="round"
          />
          <path
            d="M53 68.4 Q60 77.5 67 68.4 Q60 70.4 53 68.4 Z"
            fill="#3a1410"
          />
          <path
            d="M54.6 68.9 Q60 70.6 65.4 68.9 L64.8 70.6 Q60 72.6 55.2 70.6 Z"
            fill="#fbf8f4"
          />
          <ellipse
            cx="48.5"
            cy="64"
            rx="4"
            ry="2.8"
            fill="#c26a4e"
            opacity="0.18"
          />
          <ellipse
            cx="71.5"
            cy="64"
            rx="4"
            ry="2.8"
            fill="#c26a4e"
            opacity="0.18"
          />
          <ellipse
            cx="60"
            cy="79"
            rx="5"
            ry="2"
            fill="#ffffff"
            opacity="0.06"
          />
        </g>
      </g>
    </svg>
  );
}

/** The woman as a drawing, in the text colour. */
function WomanLine({ size, className }: FaceProps) {
  const p = useSvgId("wo");
  return (
    <svg
      viewBox="0 0 120 120"
      width={size}
      height={size}
      aria-hidden
      className={className}
    >
      <g
        className="stroke-current fill-background"
        transform="translate(60 67) scale(1.22) translate(-61 -51)"
        strokeWidth="1.45"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <ellipse cx="40.5" cy="61" rx="3.8" ry="6.2" />
        <ellipse cx="79.5" cy="61" rx="3.8" ry="6.2" />
        <path d="M60 35.8 C71.8 35.8 79.8 44.5 79.8 55.5 C79.8 61.5 78.6 66.5 76.2 70.8 C73 76.2 66.8 82.4 60 82.4 C53.2 82.4 47 76.2 43.8 70.8 C41.4 66.5 40.2 61.5 40.2 55.5 C40.2 44.5 48.2 35.8 60 35.8 Z" />
        <path d="M38.5 53 C36 35 47 24 61 24 C76 24 86 35 81.5 52 C75 45 67 42.5 60 42.5 C52 42.5 44.5 45.5 38.5 53 Z" />
        <path d="M57 26 C60 11 79 7 89 17.5 C94 23.5 91 32 84.5 36 C79.5 28 69.5 25 57 26 Z" />
        <path
          d="M43 39.5 C52 33.5 70 32.5 79 39"
          fill="none"
          strokeWidth="1.1"
        />
        <path d="M41.5 46 C50 40 70 39 79.5 45" fill="none" strokeWidth="1" />
        <path
          d="M62 24.5 C70 17.5 80 16.5 86.5 21.5"
          fill="none"
          strokeWidth="1.1"
        />
        <path d="M69 13.5 C75 11.5 81 12 85 15" fill="none" strokeWidth="1" />
        <path
          d="M43.5 44.2 L46.5 41.4 L49.5 44 L52.5 41.2 L55.5 43.6 L58.5 41 L61.5 43.4 L64.5 41 L67.5 43.6 L70.5 41.2 L73.5 44 L76.5 41.5 L79 44"
          fill="none"
          strokeWidth="1"
        />
        <g className="fill-current" stroke="none">
          <circle cx="48" cy="35.5" r="0.95" />
          <circle cx="54" cy="33" r="0.95" />
          <circle cx="60" cy="32" r="0.95" />
          <circle cx="66" cy="32.3" r="0.95" />
          <circle cx="72" cy="33.8" r="0.95" />
          <circle cx="70" cy="20.5" r="0.95" />
          <circle cx="76" cy="18.6" r="0.95" />
          <circle cx="82" cy="19.6" r="0.95" />
          <circle cx="85.5" cy="25" r="0.95" />
        </g>
        <circle cx="40.5" cy="70" r="1.8" strokeWidth="1.1" />
        <circle cx="40.5" cy="73.4" r="1.7" strokeWidth="1.1" />
        <circle cx="40.5" cy="76.6" r="1.5" strokeWidth="1.1" />
        <circle cx="79.5" cy="70" r="1.8" strokeWidth="1.1" />
        <circle cx="79.5" cy="73.4" r="1.7" strokeWidth="1.1" />
        <circle cx="79.5" cy="76.6" r="1.5" strokeWidth="1.1" />
        <path d="M48.8 51.3 Q53 48.8 57.2 51" fill="none" strokeWidth="1.8" />
        <path d="M62.8 51 Q67 48.8 71.2 51.3" fill="none" strokeWidth="1.8" />
        <ellipse cx="53" cy="57.2" rx="3.6" ry="3.9" />
        <ellipse cx="67" cy="57.2" rx="3.6" ry="3.9" />
        <circle
          className="fill-current"
          cx="53.3"
          cy="57.7"
          r="2"
          stroke="none"
        />
        <circle
          className="fill-current"
          cx="67.3"
          cy="57.7"
          r="2"
          stroke="none"
        />
        <circle
          className="fill-background"
          cx="54"
          cy="56.8"
          r="0.7"
          stroke="none"
        />
        <circle
          className="fill-background"
          cx="68"
          cy="56.8"
          r="0.7"
          stroke="none"
        />
        <path d="M57.3 64.6 Q60 67.2 62.7 64.6" fill="none" strokeWidth="1.3" />
        <path d="M53.5 69.8 Q60 76.5 66.5 69.8" fill="none" strokeWidth="1.5" />
        <path
          d="M47 64 l1.6 1.4 M49.5 63.6 l1.6 1.4 M70.9 63.6 l1.6 1.4 M73.4 64 l1.6 1.4"
          fill="none"
          strokeWidth="0.9"
          opacity="0.55"
        />
      </g>
    </svg>
  );
}

/** The man as a drawing, in the text colour. */
function ManLine({ size, className }: FaceProps) {
  const p = useSvgId("ma");
  return (
    <svg
      viewBox="0 0 120 120"
      width={size}
      height={size}
      aria-hidden
      className={className}
    >
      <g
        className="stroke-current fill-background"
        transform="translate(60 63) scale(1.24) translate(-60 -56)"
        strokeWidth="1.45"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <ellipse cx="40.5" cy="58" rx="3.8" ry="6.2" />
        <ellipse cx="79.5" cy="58" rx="3.8" ry="6.2" />
        <path d="M60 34.4 C71.8 34.4 79.8 43.5 79.8 54.5 C79.8 60.5 78.6 65.5 76.4 69.8 C73.6 75.4 68.6 80.8 63.4 82.1 C62.3 82.4 61.2 82.5 60 82.5 C58.8 82.5 57.7 82.4 56.6 82.1 C51.4 80.8 46.4 75.4 43.6 69.8 C41.4 65.5 40.2 60.5 40.2 54.5 C40.2 43.5 48.2 34.4 60 34.4 Z" />
        <path
          className="fill-current"
          d="M40.5 52 C39 35 49 27 60 27 C72 27 82 35 79.5 52 C77 44 70 40.5 60 40.5 C50 40.5 43 44 40.5 52 Z"
        />
        <path
          className="stroke-background"
          d="M66.5 29.5 Q69.5 34.5 71 41.5"
          fill="none"
          strokeWidth="1"
        />
        <path d="M48.3 49.8 Q53 47.2 57.6 49.3" fill="none" strokeWidth="2.3" />
        <path d="M62.4 49.3 Q67 47.2 71.7 49.8" fill="none" strokeWidth="2.3" />
        <ellipse cx="53" cy="55.7" rx="3.6" ry="3.8" />
        <ellipse cx="67" cy="55.7" rx="3.6" ry="3.8" />
        <circle
          className="fill-current"
          cx="53.3"
          cy="56.2"
          r="2"
          stroke="none"
        />
        <circle
          className="fill-current"
          cx="67.3"
          cy="56.2"
          r="2"
          stroke="none"
        />
        <circle
          className="fill-background"
          cx="54"
          cy="55.3"
          r="0.7"
          stroke="none"
        />
        <circle
          className="fill-background"
          cx="68"
          cy="55.3"
          r="0.7"
          stroke="none"
        />
        <path d="M57.2 62.8 Q60 65.4 62.8 62.8" fill="none" strokeWidth="1.3" />
        <path
          d="M53 68.4 Q60 77.5 67 68.4 Q60 70.4 53 68.4 Z"
          strokeWidth="1.4"
        />
        <path d="M54.6 69.1 Q60 71.2 65.4 69.1" fill="none" strokeWidth="0.9" />
      </g>
    </svg>
  );
}

/**
 * The agent's face for a persona. `colour` where it talks, `line` in small
 * admin places. Assistant is the AI mark in either.
 */
export function AgentFace({
  persona,
  variant = "colour",
  size,
  className,
}: {
  persona: AgentPersona;
  variant?: "colour" | "line";
  size: number;
  className?: string;
}) {
  if (persona === "assistant") {
    return <AssistantMark size={size} className={className} />;
  }
  if (variant === "line") {
    return persona === "woman" ? (
      <WomanLine size={size} className={className} />
    ) : (
      <ManLine size={size} className={className} />
    );
  }
  return persona === "woman" ? (
    <WomanColour size={size} className={className} />
  ) : (
    <ManColour size={size} className={className} />
  );
}
