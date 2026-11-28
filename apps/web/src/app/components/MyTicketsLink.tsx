"use client";

import Link from "next/link";
import { Button } from "@mui/material";
import { useUserId } from "@/lib/use-user-id";

export default function MyTicketsLink() {
  const userId = useUserId();
  return userId ? (
    <Button component={Link} color="inherit" href="/my-tickets">
      My tickets
    </Button>
  ) : null;
}
