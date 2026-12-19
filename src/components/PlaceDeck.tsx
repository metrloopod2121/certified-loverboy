"use client";

import Image from "next/image";
import { Camera, MapPin } from "lucide-react";
import { getPlacePhoto } from "@/lib/placePhotos";
import type { DateIdea } from "@/lib/types";
import { useLang, useT } from "@/hooks/useLang";
import { metroStations, metroLineTone } from "@/lib/metro";
import { formatEventWhen } from "@/lib/i18n";

export default function PlaceDeck({ places, onOpen, onMap }: {
  places: DateIdea[];
  onOpen: (id: string) => void;
  onMap: (place: DateIdea) => void;
}) {
  const { lang } = useLang();
  const t = useT();

  return (
    <div className="place-deck place-list" aria-label={t("storageTitle")}>
      {places.map((place, index) => {
        const photo = getPlacePhoto(place.title);
        const stations = metroStations(place.locations[0]?.metro);
        return (
          <div className="place-deck-slot" key={place.id}>
            <article className="place-glass" aria-label={place.title}>
              {photo && <Image className="place-photo" src={photo.src} alt="" fill unoptimized loading={index < 2 ? "eager" : "lazy"} sizes="(max-width: 550px) 90vw, 480px" />}
              <div className="place-photo-blur" aria-hidden="true" />
              <div className="place-photo-shade" aria-hidden="true" />
              <button className="place-glass-open" onClick={() => onOpen(place.id)}>
                <h2>{place.title}</h2>
                {stations.length > 0 ? (
                  <p className="place-metro">{stations.map((station) => (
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
              {photo && <a className="place-photo-source" href={photo.source} target="_blank" rel="noreferrer" aria-label={lang === "ru" ? "Источник фотографии" : "Photo source"} title={new URL(photo.source).hostname}><Camera size={12}/></a>}
            </article>
          </div>
        );
      })}
    </div>
  );
}
