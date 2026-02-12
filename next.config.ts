import type { NextConfig } from "next";
const { withAuth } = require("better-auth");

const nextConfig: NextConfig = {
  /* config options here */
};

// Note: do not call `withAuth` at config-load time. Some packages
// export runtime middleware or require a different import shape which
// can cause errors when Next loads the config. Configure auth at
// runtime inside your middleware instead.

export default nextConfig;
