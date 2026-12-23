import React from "react";
import { Short } from "../../engine/Short";
import type { Timeline } from "../../engine/types";
import data from "./timeline.json";
import { RabbitsWorld } from "./World";

const timeline = data as unknown as Timeline;
const world = () => new RabbitsWorld(timeline);

export const rabbits = { id: "rabbits", frames: timeline.total, component: () => <Short timeline={timeline} world={world} /> };
