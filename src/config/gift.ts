export interface GiftBoxMessage {
  id: string;
  label: string;
  ribbonColor: string;
  boxColor: string;
  title: string;
  badge: string;
  message: string;
  footer: string;
}

export type OrnamentStyleId = "ruby" | "goldStar" | "pearl" | "heart" | "candy";

export interface OrnamentStyle {
  id: OrnamentStyleId;
  name: string;
  color: string;
  emissive: string;
}

export type LightPaletteId = "classic" | "candlelight" | "roseGold" | "peppermint";

export interface LightPalette {
  id: LightPaletteId;
  name: string;
  colors: string[];
  starColor: string;
  skyGlowA: string;
  skyGlowB: string;
  skyGlowC: string;
}

/**
 * ✨ EASY PERSONALIZATION CONFIG ✨
 * Edit the names, card message, gift boxes, and snowman quotes below!
 * Tip: You can also customize names via URL query params without editing code:
 *   ?to=Luna&from=Alex
 */
export const GIFT_CONFIG = {
  recipientName: "Pei Tsen",
  recipientNativeName: "劉珮岑",
  senderName: "Tuan",
  mainCard: {
    badge: "A Christmas Letter For You",
    title: "Merry Christmas",
    paragraphs: [
      "I made you this little snowy red Christmas wonderland so you can hang ornaments on your own tree, poke a cheerful snowman, listen to a cozy music box, and unwrap a few festive surprises.",
      "Thank you for bringing so much warmth, laughter, and joy into this year. You truly make every ordinary moment brighter and cozier.",
      "Wishing you warm cocoa nights, magical memories, and the happiest holiday season ever!",
    ],
    signOff: "With warmest Christmas hugs,",
  },
  giftBoxes: [
    {
      id: "gift-joke",
      label: "Velvet Crimson Gift",
      boxColor: "#c81d38",
      ribbonColor: "#ffd875",
      title: "A Little Christmas Joke",
      badge: "Gift #1 · Holiday Joke",
      message:
        "What do snowmen eat for Christmas breakfast?\n\nFrosted Flakes!\n\n(Bonus: Why are Christmas trees so bad at knitting? Because they always drop their needles!)",
      footer: "Unwrap the other two gifts under the tree for a quote and a story",
    },
    {
      id: "gift-quote",
      label: "Snowy Cream Gift",
      boxColor: "#fff1e6",
      ribbonColor: "#d91e3a",
      title: "A Winter Quote For You",
      badge: "Gift #2 · Cozy Quote",
      message:
        "“Christmas isn’t a season — it’s a feeling. It lives in the warmth of the people who make ordinary winter days glow a little brighter just by being in your life.”",
      footer: "Unwrap the other gifts under the tree for a joke and a short story",
    },
    {
      id: "gift-story",
      label: "Evergreen Ribbon Gift",
      boxColor: "#1b6b4c",
      ribbonColor: "#ff4763",
      title: "The Star on the Tallest Pine",
      badge: "Gift #3 · Short Story",
      message:
        "Every December, a quiet pine tree at the edge of a snowy village wished it could keep the whole town warm. One freezing Christmas Eve, a little golden star drifted down from the sky and rested right on its highest branch. The star couldn't melt the snow, but its soft light made everyone pause, look up, and smile together in the cold night — and the pine realized that sometimes, simply being a bright spark for someone else is the best warmth of all.",
      footer: "Click anywhere on the tree to hang ornaments or tap the star on top",
    },
  ] satisfies GiftBoxMessage[],
  snowmanQuotes: [
    "Ho ho hey! That tickles my snow buttons!",
    "Merry Christmas! Do I look festive in red?",
    "Ooh, love your tree decorating skills — hang another ornament!",
    "Click the little red music box on the stump for a Christmas tune!",
    "Psst... tap the golden star on top of the tree!",
    "Did you open the red letter postbox yet? Tuan left a note for you!",
    "Did you unwrap all 3 gifts under the tree — the joke, quote, and story?",
    "Sending you a warm Christmas hug (without melting, promise)!",
  ],
} as const;

export const ORNAMENT_STYLES: OrnamentStyle[] = [
  { id: "ruby", name: "Ruby Bauble", color: "#e62243", emissive: "#b3122c" },
  { id: "goldStar", name: "Golden Star", color: "#ffdd7d", emissive: "#e8a32c" },
  { id: "heart", name: "Velvet Heart", color: "#ff5c8a", emissive: "#cf2356" },
  { id: "pearl", name: "Snowy Pearl", color: "#fff3e8", emissive: "#ffd5b5" },
  { id: "candy", name: "Crimson Crystal", color: "#ff3352", emissive: "#c91432" },
];

export const LIGHT_PALETTES: LightPalette[] = [
  {
    id: "classic",
    name: "Classic Crimson & Gold",
    colors: ["#ffdf85", "#ff3b5c", "#fff2cc", "#ff6b81", "#ffd166"],
    starColor: "#ffe48f",
    skyGlowA: "#e63956",
    skyGlowB: "#ff9e7d",
    skyGlowC: "#ffd98a",
  },
  {
    id: "candlelight",
    name: "Warm Candlelight",
    colors: ["#ffe6a3", "#ffc966", "#fff6d9", "#ffb347", "#ffe08a"],
    starColor: "#fff0b8",
    skyGlowA: "#ffb366",
    skyGlowB: "#d94e67",
    skyGlowC: "#ffe7a8",
  },
  {
    id: "roseGold",
    name: "Rose Berry & Champagne",
    colors: ["#ff7aa2", "#ffe3b3", "#ff476c", "#ffc2d4", "#fff0cf"],
    starColor: "#ffe8c2",
    skyGlowA: "#ff668c",
    skyGlowB: "#c93b5b",
    skyGlowC: "#ffd6b0",
  },
  {
    id: "peppermint",
    name: "Peppermint Sparkle",
    colors: ["#ff2e4c", "#ffffff", "#ff5e78", "#ffe8b3", "#ff3855"],
    starColor: "#fff4cc",
    skyGlowA: "#ff4766",
    skyGlowB: "#ffb8c6",
    skyGlowC: "#ffe09e",
  },
];
