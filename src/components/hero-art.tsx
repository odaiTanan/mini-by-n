import { Heart, Sparkles } from "lucide-react";
import hero from "@/assets/n-bites-8.asset.json";
import side from "@/assets/n-bites-7.asset.json";
import small from "@/assets/n-bites-2.asset.json";
const variant = (url: string, suffix: string) => url.replace(/\.jpg$/, `${suffix}.jpg`);
export function HeroArt() {
  return (
    <div className="hero-art">
      <div className="arch-line" />
      <div className="main-photo">
        <img
          src={hero.url}
          srcSet={`${variant(hero.url, "-640")} 640w, ${variant(hero.url, "-768")} 768w, ${variant(hero.url, "-960")} 960w, ${hero.url} 1280w`}
          sizes="(max-width: 767px) 245px, 330px"
          alt="ميني برجر N Bites بالجبن والخضروات"
          width={1280}
          height={1280}
          fetchPriority="high"
          decoding="sync"
        />
      </div>
      <div className="mini-photo first">
        <img
          src={side.url}
          srcSet={`${variant(side.url, "-400")} 400w, ${side.url} 584w`}
          sizes="(max-width: 767px) 130px, 170px"
          alt="صينية ميني ساندويتش بتقديم ذهبي"
          width={200}
          height={220}
          fetchPriority="low"
        />
      </div>
      <div className="mini-photo second">
        <img
          src={small.url}
          srcSet={`${variant(small.url, "-360")} 360w, ${small.url} 480w`}
          sizes="(max-width: 767px) 105px, 137px"
          alt="ضيافة ميني ساندويتش"
          width={180}
          height={220}
          fetchPriority="low"
        />
      </div>
      <div className="round-seal">
        <span>MADE WITH</span>
        <Heart />
        <span>LOVE</span>
      </div>
      <Sparkles className="sparkle one" />
      <Sparkles className="sparkle two" />
      <span className="art-caption">A little bite of happiness.</span>
    </div>
  );
}
