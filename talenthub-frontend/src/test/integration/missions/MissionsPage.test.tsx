
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import MissionsPage from "../../../pages/missions/MissionsPage";
import authService from "../../../services/authService";
import missionService from "../../../services/missionService";
import favoriteService from "../../../services/favoriteService";
import skillService from "../../../services/skillService";
import type { Mission } from "../../../types/mission";

vi.mock("../../../services/authService", () => ({
    default: {
        getCurrentUser: vi.fn(),
    },
}));

vi.mock("../../../services/missionService", () => ({
    default: {
        getPublicAll: vi.fn(),
        getAll: vi.fn(),
        getById: vi.fn(),
        deleteMission: vi.fn(),
        update: vi.fn(),
    },
}));

vi.mock("../../../services/favoriteService", () => ({
    default: {
        getByFreelance: vi.fn(),
        add: vi.fn(),
        remove: vi.fn(),
    },
}));

vi.mock("../../../services/skillService", () => ({
    default: {
        getAll: vi.fn(),
    },
}));

const publicMission = {
    id: 1,
    title: "Application e-commerce",
    description: "Développement d'une plateforme e-commerce",
    location: "Lyon",
    remote: true,
};

const openMission = {
    ...publicMission,
    budget: 4000,
    status: "OPEN",
    clientId: 10,
    skillIds: [1],
} as Mission;

const closedMission = {
    id: 2,
    title: "Dashboard analytique",
    description: "Création d'un tableau de bord",
    location: "Paris",
    remote: false,
    budget: 3500,
    status: "CLOSED",
    clientId: 10,
    skillIds: [],
} as Mission;

const canceledMission = {
    id: 3,
    title: "Application mobile",
    description: "Développement mobile",
    location: "Lyon",
    remote: true,
    budget: 3000,
    status: "CANCELED",
    clientId: 20,
    skillIds: [],
} as Mission;

const freelance = {
    id: 7,
    email: "freelance@test.com",
    role: "FREELANCE",
} as const;

const client = {
    id: 10,
    email: "client@test.com",
    role: "CLIENT",
} as const;

function renderPage() {
    const queryClient = new QueryClient({
        defaultOptions: {
            queries: { retry: false },
            mutations: { retry: false },
        },
    });

    return render(
        <QueryClientProvider client={queryClient}>
            <MemoryRouter>
                <MissionsPage />
            </MemoryRouter>
        </QueryClientProvider>
    );
}

describe("MissionsPage", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        sessionStorage.clear();

        vi.mocked(missionService.getPublicAll).mockResolvedValue([]);
        vi.mocked(missionService.getAll).mockResolvedValue([]);
        vi.mocked(favoriteService.getByFreelance).mockResolvedValue([]);
        vi.mocked(favoriteService.add).mockResolvedValue(undefined);
        vi.mocked(favoriteService.remove).mockResolvedValue(undefined);
        vi.mocked(skillService.getAll).mockResolvedValue([]);
    });

    it("should display public missions without authentication", async () => {
        vi.mocked(missionService.getPublicAll).mockResolvedValue([
            publicMission,
        ]);

        renderPage();

        expect(
            await screen.findByText("Application e-commerce")
        ).toBeInTheDocument();

        expect(
            screen.getByRole("heading", { name: "Explorer les missions" })
        ).toBeInTheDocument();

        expect(missionService.getPublicAll).toHaveBeenCalled();
        expect(missionService.getAll).not.toHaveBeenCalled();

        expect(screen.queryByText("4000 €")).not.toBeInTheDocument();
        expect(
            screen.getAllByRole("combobox")
        ).toHaveLength(1);
        expect(
            screen.queryByRole("button", { name: "Ajouter aux favoris" })
        ).not.toBeInTheDocument();
    });

    it("should display complete missions for an authenticated freelance", async () => {
        sessionStorage.setItem("authorization", "Basic test-token");

        vi.mocked(authService.getCurrentUser).mockResolvedValue(
            freelance as never
        );

        vi.mocked(missionService.getAll).mockResolvedValue([
            openMission,
        ]);

        vi.mocked(skillService.getAll).mockResolvedValue([
            { id: 1, name: "Java" },
        ] as never);

        renderPage();

        expect(
            await screen.findByText("Application e-commerce")
        ).toBeInTheDocument();

        expect(screen.getByText("OPEN")).toBeInTheDocument();
        expect(screen.getByText(/4\s*000\s*€/)).toBeInTheDocument();
        expect(screen.getByText("Java")).toBeInTheDocument();

        expect(missionService.getAll).toHaveBeenCalled();
        expect(missionService.getPublicAll).not.toHaveBeenCalled();

        expect(
            screen.getByRole("button", { name: "Ajouter aux favoris" })
        ).toBeInTheDocument();
    });

    it("should display only missions belonging to the authenticated client", async () => {
        sessionStorage.setItem("authorization", "Basic test-token");

        vi.mocked(authService.getCurrentUser).mockResolvedValue(
            client as never
        );

        vi.mocked(missionService.getAll).mockResolvedValue([
            openMission,
            canceledMission,
        ]);

        renderPage();

        expect(
            await screen.findByText("Mes missions")
        ).toBeInTheDocument();

        expect(
            screen.getByText("Application e-commerce")
        ).toBeInTheDocument();

        expect(
            screen.queryByText("Application mobile")
        ).not.toBeInTheDocument();

        expect(
            screen.queryByRole("button", { name: /favoris/i })
        ).not.toBeInTheDocument();
    });

    it("should filter missions by title or description", async () => {
        const user = userEvent.setup();

        vi.mocked(missionService.getPublicAll).mockResolvedValue([
            publicMission,
            {
                ...publicMission,
                id: 2,
                title: "Dashboard analytique",
                description: "Création d'un tableau de bord",
            },
        ]);

        renderPage();

        await screen.findByText("Application e-commerce");

        await user.type(
            screen.getByPlaceholderText("Rechercher une mission..."),
            "dashboard"
        );

        expect(
            screen.getByText("Dashboard analytique")
        ).toBeInTheDocument();

        expect(
            screen.queryByText("Application e-commerce")
        ).not.toBeInTheDocument();
    });

    it("should filter authenticated missions by status", async () => {
        const user = userEvent.setup();

        sessionStorage.setItem("authorization", "Basic test-token");

        vi.mocked(authService.getCurrentUser).mockResolvedValue(
            freelance as never
        );

        vi.mocked(missionService.getAll).mockResolvedValue([
            openMission,
            closedMission,
            canceledMission,
        ]);

        renderPage();

        await screen.findByText("Application e-commerce");

        const selects = screen.getAllByRole("combobox");

        await user.selectOptions(selects[0], "CLOSED");

        expect(
            screen.getByText("Dashboard analytique")
        ).toBeInTheDocument();

        expect(
            screen.queryByText("Application e-commerce")
        ).not.toBeInTheDocument();

        expect(
            screen.queryByText("Application mobile")
        ).not.toBeInTheDocument();
    });

    it("should filter missions by remote or onsite", async () => {
        const user = userEvent.setup();

        vi.mocked(missionService.getPublicAll).mockResolvedValue([
            publicMission,
            {
                ...publicMission,
                id: 2,
                title: "Dashboard analytique",
                remote: false,
            },
        ]);

        renderPage();

        await screen.findByText("Application e-commerce");

        await user.selectOptions(
            screen.getByRole("combobox"),
            "ONSITE"
        );

        expect(
            screen.getByText("Dashboard analytique")
        ).toBeInTheDocument();

        expect(
            screen.queryByText("Application e-commerce")
        ).not.toBeInTheDocument();
    });

    it("should add a mission to favorites", async () => {
        const user = userEvent.setup();

        sessionStorage.setItem("authorization", "Basic test-token");

        vi.mocked(authService.getCurrentUser).mockResolvedValue(
            freelance as never
        );

        vi.mocked(missionService.getAll).mockResolvedValue([
            openMission,
        ]);

        renderPage();

        await screen.findByText("Application e-commerce");

        await user.click(
            screen.getByRole("button", {
                name: "Ajouter aux favoris",
            })
        );

        await waitFor(() => {
            expect(favoriteService.add).toHaveBeenCalledWith(
                freelance.id,
                openMission.id
            );
        });
    });

    it("should remove a mission from favorites", async () => {
        const user = userEvent.setup();

        sessionStorage.setItem("authorization", "Basic test-token");

        vi.mocked(authService.getCurrentUser).mockResolvedValue(
            freelance as never
        );

        vi.mocked(missionService.getAll).mockResolvedValue([
            openMission,
        ]);

        vi.mocked(favoriteService.getByFreelance).mockResolvedValue([
            { id: 1, missionId: openMission.id },
        ] as never);

        renderPage();

        await screen.findByText("Application e-commerce");

        await user.click(
            screen.getByRole("button", {
                name: "Retirer des favoris",
            })
        );

        await waitFor(() => {
            expect(favoriteService.remove).toHaveBeenCalledWith(
                freelance.id,
                openMission.id
            );
        });
    });

    it("should reset all filters", async () => {
        const user = userEvent.setup();

        vi.mocked(missionService.getPublicAll).mockResolvedValue([
            publicMission,
            {
                ...publicMission,
                id: 2,
                title: "Dashboard analytique",
                remote: false,
            },
        ]);

        renderPage();

        await screen.findByText("Application e-commerce");

        const searchInput = screen.getByPlaceholderText(
            "Rechercher une mission..."
        );

        await user.type(searchInput, "dashboard");

        await user.click(
            screen.getByRole("button", { name: "Réinitialiser" })
        );

        expect(searchInput).toHaveValue("");

        expect(
            screen.getByText("Application e-commerce")
        ).toBeInTheDocument();

        expect(
            screen.getByText("Dashboard analytique")
        ).toBeInTheDocument();
    });

    it("should display an error when missions cannot be retrieved", async () => {
        vi.mocked(missionService.getPublicAll).mockRejectedValue(
            new Error("Network error")
        );

        renderPage();

        expect(
            await screen.findByText(/Impossible de récupérer les missions/)
        ).toBeInTheDocument();

        expect(screen.getByText(/Network error/)).toBeInTheDocument();
    });

    it("should display an empty state when no missions are available", async () => {
        renderPage();

        expect(
            await screen.findByText("Aucune mission trouvée")
        ).toBeInTheDocument();

        expect(
            screen.getByText("Aucune mission disponible pour le moment.")
        ).toBeInTheDocument();
    });
});
