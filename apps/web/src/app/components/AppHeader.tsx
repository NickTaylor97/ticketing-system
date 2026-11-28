"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { Box, Stack, Typography } from "@mui/material";
import AuthControls from "./AuthControls";

export default function AppHeader({
  children,
  actions = <AuthControls />,
}: {
  children?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <Stack
      component="header"
      direction="row"
      useFlexGap
      spacing={2}
      sx={{
        py: 3,
        mb: 4,
        alignItems: "center",
        flexWrap: "wrap",
        borderBottom: 1,
        borderColor: "divider",
      }}
    >
      <Typography
        component={Link}
        href="/"
        variant="h5"
        aria-label="Gather home"
        sx={{
          fontWeight: 800,
          letterSpacing: -1,
          color: "text.primary",
          textDecoration: "none",
        }}
      >
        gather
        <Box component="span" sx={{ color: "primary.main" }}>
          .
        </Box>
      </Typography>
      {children && (
        <Stack
          component="nav"
          aria-label="Main navigation"
          direction="row"
          useFlexGap
          spacing={1}
          sx={{
            order: { xs: 3, md: 0 },
            width: { xs: "100%", md: "auto" },
            flexWrap: "wrap",
          }}
        >
          {children}
        </Stack>
      )}
      <Box sx={{ ml: "auto" }}>{actions}</Box>
    </Stack>
  );
}
