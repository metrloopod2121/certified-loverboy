"use client";

import { useEffect, useRef } from "react";
import { MapPin } from "lucide-react";
import type { DateIdea } from "@/lib/types";
import { useLang, useT } from "@/hooks/useLang";
import { metroStations, metroLineTone } from "@/lib/metro";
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
        card.style.opacity = String(Math.max(0.65, 1 - distance * 0.08));
        slot.toggleAttribute("data-distant", distance > 1.8);
      });
    }
    function schedule() { if (!frame) frame = requestAnimationFrame(paint); }
    function measure() {
      if (!el) return;
      const step = Math.min(132, el.clientHeight * 0.25);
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
      {places.map((place, index) => (
        <div className="place-deck-slot" key={place.id} style={{ zIndex: index + 1 }}>
          <article className="place-glass" aria-label={place.title}>
            <button className="place-glass-open" onClick={() => onOpen(place.id)}>
              <h2>{place.title}</h2>
              {metroStations(place.locations[0]?.metro).length > 0 ? (
                <p className="place-metro">{metroStations(place.locations[0]?.metro).map((station) => (
                  <span className="place-station" key={station}><span aria-hidden="true" className={`place-line-dot ${metroLineTone(station) ?? "bg-[var(--app-muted)]"}`} />{station}</span>
                ))}</p>
              ) : <p>{place.locations[0]?.address || t("noAddress")}</p>}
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
