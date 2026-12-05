import React from "react";
import { Composition, registerRoot } from "remotion";
import { Scene, Reel } from "./Scene";
import {
  defaults,
  dimensions,
  directionIds,
  templateIds,
  motion,
} from "./system";
function Root() {
  return (
    <>
      {directionIds.flatMap((direction) =>
        templateIds.map((template) => {
          const p = defaults(direction, template);
          return (
            <Composition
              key={direction + template}
              id={direction + "-" + template}
              component={Scene}
              defaultProps={p}
              {...dimensions(p)}
              calculateMetadata={({ props }) => dimensions(props)}
            />
          );
        })
      )}
      {directionIds.map((direction) => (
        <Composition
          key={direction}
          id={"reel-" + direction}
          component={Reel}
          defaultProps={{ direction }}
          width={960}
          height={540}
          fps={25}
          durationInFrames={
            Math.round(motion.demoSeconds * 25) * templateIds.length
          }
        />
      ))}
    </>
  );
}
registerRoot(Root);
