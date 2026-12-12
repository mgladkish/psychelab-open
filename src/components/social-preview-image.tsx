import { ImageResponse } from "next/og";

import {
  getSocialPreviewCopy,
  type SocialPreviewLocale,
} from "@/domain/presentation/social-preview";

export const socialPreviewSize = Object.freeze({ width: 1200, height: 630 });

export function renderSocialPreviewImage(locale: SocialPreviewLocale) {
  const copy = getSocialPreviewCopy(locale);

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "62px 68px 54px",
        color: "#f5f3ff",
        background:
          "radial-gradient(circle at 10% 12%, rgba(153, 132, 255, 0.28), transparent 31%), radial-gradient(circle at 92% 18%, rgba(92, 184, 255, 0.17), transparent 27%), #171a25",
        fontFamily: "Arial, sans-serif",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div
            style={{
              width: 68,
              height: 68,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              border: "2px solid #b9a9ff",
              borderRadius: 15,
              color: "#171a25",
              background: "#b9a9ff",
              fontFamily: "Georgia, serif",
              fontSize: 42,
            }}
          >
            Ψ
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
            <span style={{ fontSize: 30, fontWeight: 800 }}>
              PsycheLab Open
            </span>
            <span
              style={{
                color: "#aaa7b8",
                fontSize: 15,
                fontWeight: 700,
                letterSpacing: "0.08em",
              }}
            >
              {copy.eyebrow}
            </span>
          </div>
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            height: 42,
            padding: "0 17px",
            border: "1px solid #5d6070",
            borderRadius: 999,
            color: "#c8c5d3",
            fontSize: 15,
            fontWeight: 700,
          }}
        >
          EN · ΕΛ
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        <div
          style={{
            maxWidth: 930,
            fontFamily: "Georgia, serif",
            fontSize: locale === "el" ? 65 : 72,
            fontWeight: 700,
            lineHeight: 1.02,
            letterSpacing: "-0.035em",
          }}
        >
          {copy.title}
        </div>
        <div
          style={{
            maxWidth: 950,
            color: "#c8c5d3",
            fontSize: 25,
            lineHeight: 1.35,
          }}
        >
          {copy.body}
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        <div style={{ display: "flex", alignItems: "center" }}>
          {copy.journey.map((step, index) => (
            <div
              key={step}
              style={{ display: "flex", alignItems: "center", flex: 1 }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  color: index === 0 ? "#f5f3ff" : "#aaa7b8",
                  fontSize: 14,
                  fontWeight: 800,
                  letterSpacing: "0.07em",
                }}
              >
                <span
                  style={{
                    width: 12,
                    height: 12,
                    border: "2px solid #b9a9ff",
                    borderRadius: 99,
                    background: index === 0 ? "#b9a9ff" : "transparent",
                  }}
                />
                {step}
              </div>
              {index < copy.journey.length - 1 ? (
                <span
                  style={{
                    height: 1,
                    margin: "0 18px",
                    flex: 1,
                    background: "#4b4e5d",
                  }}
                />
              ) : null}
            </div>
          ))}
        </div>
        <div
          style={{
            color: "#b9a9ff",
            fontSize: 14,
            fontWeight: 800,
            letterSpacing: "0.11em",
          }}
        >
          {copy.boundary}
        </div>
      </div>
    </div>,
    socialPreviewSize,
  );
}
