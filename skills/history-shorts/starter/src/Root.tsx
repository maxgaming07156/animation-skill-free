import React from "react";
import { Composition } from "remotion";
import { rabbits } from "./shorts/rabbits";

/** Add each new short here. The id is the name you pass to every tool. */
const SHORTS = [rabbits];

export const Root: React.FC = () => (
  <>
    {SHORTS.map((s) => (
      <Composition key={s.id} id={s.id} component={s.component} durationInFrames={s.frames} fps={30} width={1080} height={1920} />
    ))}
  </>
);
