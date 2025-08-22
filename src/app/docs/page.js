"use client";
import { useEffect } from "react";
import "swagger-ui-dist/swagger-ui.css";

export default function DocsPage() {
  useEffect(() => {
    (async () => {
      const SwaggerUI = (await import("swagger-ui-dist/swagger-ui-es-bundle"))
        .default;
      const StandalonePreset = (
        await import("swagger-ui-dist/swagger-ui-standalone-preset")
      ).default;
      SwaggerUI({
        dom_id: "#swagger",
        url: "/api/docs",
        presets: [SwaggerUI.presets.apis, StandalonePreset],
        layout: "BaseLayout",
      });
    })();
  }, []);
  return <div id="swagger" style={{ height: "100vh" }} />;
}
