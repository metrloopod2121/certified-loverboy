"use client";

import { useEffect, useRef } from "react";
import { MapPin } from "lucide-react";
import type { DateIdea } from "@/lib/types";
import { useLang, useT } from "@/hooks/useLang";
import { formatEventWhen } from "@/lib/i18n";

export default function PlaceDeck({ places, onOpen, onMap }: {
  places: DateIdea[];
  onOpen: (id: string) => void;
  onMap: (place: DateIdea) => void;
}) {
  const viewport = useRef<HTMLDivElement>(null);
  const { lang } = useLang();
  const t = useT();

  useEffect(() => {
    const el = viewport.current;
    if (!el) return;
    let frame = 0;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    function paint() {
      frame = 0;
      if (!el) return;
      const center = el.scrollTop + el.clientHeight / 2;
      const step = el.querySelector<HTMLElement>(".place-deck-slot")?.offsetHeight || 148;
      el.querySelectorAll<HTMLElement>(".place-deck-slot").forEach((slot) => {
        const distance = Math.abs(slot.offsetTop + slot.offsetHeight / 2 - center) / step;
        const card = slot.firstElementChild as HTMLElement;
        const scale = reduced.matches ? 1 : Math.max(0.66, 1 - distance * 0.085);
        card.style.transform = `scale(${scale})`;
        card.style.opacity = String(Math.max(0.3, 1 - distance * 0.16));
        slot.style.zIndex = String(Math.max(0, 100 - Math.round(distance * 10)));
        slot.toggleAttribute("data-distant", distance > 1.8);
        slot.toggleAttribute("data-receding", distance > 0.6);
        slot.toggleAttribute("data-below", slot.offsetTop + slot.offsetHeight / 2 > center);
      });
    }
    function schedule() { if (!frame) frame = requestAnimationFrame(paint); }
    function measure() {
      if (!el) return;
      const step = Math.min(148, el.clientHeight * 0.25);
      el.style.setProperty("--deck-step", `${step}px`);
      el.style.setProperty("--deck-pad", `${Math.max(0, (el.clientHeight - step) / 2)}px`);
      schedule();
    }
    measure();
    el.scrollTop = 0;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    el.addEventListener("scroll", schedule, { passive: true });
    reduced.addEventListener("change", schedule);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      el.removeEventListener("scroll", schedule);
      reduced.removeEventListener("change", schedule);
    };
  }, [places]);

  return (
    <div className="place-deck" ref={viewport} aria-label={t("storageTitle")}>
      {places.map((place) => (
        <div className="place-deck-slot" key={place.id}>
          <article className="place-glass" aria-label={place.title}>
            <button className="place-glass-open" onClick={() => onOpen(place.id)}>
              <h2>{place.title}</h2>
              <p>{place.locations[0]?.metro || place.locations[0]?.address || t("noAddress")}</p>
              {place.priceNote && <p className="place-price">{place.priceNote}</p>}
              {place.eventStartsAt && <p className="place-event">{formatEventWhen(lang, place.eventStartsAt, place.eventEndsAt)}</p>}
              <span className="place-tags">{place.tags.slice(0, 4).map(({ tag }) => tag.name).join(" · ")}</span>
            </button>
            {place.locations.some((loc) => loc.lat != null && loc.lng != null) && (
              <button className="place-map-link" onClick={() => onMap(place)} aria-label={t("showOnMapAria")}><MapPin size={16} /></button>
            )}
          </article>
        </div>
      ))}
    </div>
  );
}
