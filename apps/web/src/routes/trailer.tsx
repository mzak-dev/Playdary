import { createFileRoute } from "@tanstack/react-router";
import { Trailer } from "../components/trailer/trailer";

export const Route = createFileRoute("/trailer")({ component: Trailer });
