import React, { useLayoutEffect, useRef, useState } from "react";
import {
  Composition,
  AbsoluteFill,
  Img,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
  delayRender,
  continueRender,
  registerRoot,
} from "remotion";
import { renderer } from "../app/light";
const Pour = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "#001c12" }}>
      <Img
        src={staticFile("fluid/" + String(frame).padStart(3, "0") + ".png")}
        style={{ width: "100%" }}
      />
      <div
        style={{
          position: "absolute",
          top: "54%",
          left: "35%",
          width: "30%",
          height: "18%",
          opacity: 0.925,
          filter: "brightness(0) invert(1)",
        }}
      >
        {Array.from({ length: 32 }, (_, i) => {
          const x = (i - 15.5) / 16;
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: (i * 100) / 32 + "%",
                width: "3.3%",
                height: "100%",
                top: -4 * x * x + "%",
                overflow: "hidden",
              }}
            >
              <Img
                src={staticFile("logo.png")}
                style={{
                  position: "absolute",
                  height: "100%",
                  width: 3030.3 + "%",
                  maxWidth: "none",
                  left: -i * 94.697 + "%",
                }}
              />
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
const Day = ({ lamp = false }: { lamp?: boolean }) => {
  const frame = useCurrentFrame(),
    config = useVideoConfig();
  const progress = frame / (config.durationInFrames - 1);
  const p = lamp ? 0.705 + progress * 0.295 : progress;
  const ref = useRef<HTMLCanvasElement>(null);
  const [loading] = useState(() => delayRender());
  const engine = useRef<Awaited<ReturnType<typeof renderer>> | null>(null);
  useLayoutEffect(() => {
    renderer(ref.current!, staticFile).then((r) => {
      engine.current = r;
      r.paint(p, 1440, 900, 514, 440, 660);
      continueRender(loading);
    });
  }, []);
  useLayoutEffect(() => {
    engine.current?.paint(p, 1440, 900, 514, 440, 660);
  }, [p]);
  const t = Math.round(450 + 900 * p),
    time =
      String(Math.floor(t / 60) % 12 || 12).padStart(2, "0") +
      ":" +
      String(t % 60).padStart(2, "0");
  return (
    <AbsoluteFill>
      <style>
        {"@font-face{font-family:A;src:url(" +
          staticFile("arabic.woff2") +
          ")}@font-face{font-family:M;src:url(" +
          staticFile("latin.woff2") +
          ")}"}
      </style>
      <canvas ref={ref} width={1440} height={900} />
      <Img
        src={staticFile("logo.png")}
        style={{
          position: "absolute",
          top: 50,
          right: 65,
          width: 141,
          filter: p > 0.765 ? "brightness(0) invert(1)" : "brightness(.58)",
        }}
      />
      <div
        dir="rtl"
        style={{
          position: "absolute",
          right: 78,
          top: 311,
          color: p > 0.765 ? "#ffedbe" : "#012d17",
          fontFamily: "A",
          fontWeight: 680,
          fontSize: 62,
        }}
      >
        لكل وقت قهوته
        <div
          style={{
            display: "flex",
            alignItems: "center",
            fontSize: 47,
            fontWeight: 400,
            gap: 18,
          }}
        >
          {t < 720 ? "ص" : "م"}
          <span
            dir="ltr"
            style={{ fontFamily: "M", fontWeight: 200, fontSize: 129 }}
          >
            {time}
          </span>
        </div>
      </div>
    </AbsoluteFill>
  );
};
const Root = () => (
  <>
    <Composition
      id="Pour"
      component={Pour}
      width={1254}
      height={1254}
      fps={30}
      durationInFrames={144}
    />
    <Composition
      id="Day"
      component={Day}
      width={1440}
      height={900}
      fps={30}
      durationInFrames={180}
    />
    <Composition
      id="Lamp"
      component={() => <Day lamp />}
      width={1440}
      height={900}
      fps={30}
      durationInFrames={105}
    />
  </>
);
registerRoot(Root);
