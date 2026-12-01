
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router-dom";

import MissionDetailsPage from "../../../pages/missions/MissionDetailsPage";

import authService from "../../../services/authService";
import missionService from "../../../services/missionService";
import applicationService from "../../../services/applicationService";
import skillService from "../../../services/skillService";

vi.mock("../../../services/authService", () => ({
    default: {
        getCurrentUser: vi.fn(),
    },
}));

vi.mock("../../../services/missionService", () => ({
    default: {
        getPublicAll: vi.fn(),
        getById: vi.fn(),
        update: vi.fn(),
        deleteMission: vi.fn(),
    },
}));

vi.mock("../../../services/applicationService", () => ({
    default: {
        getAll: vi.fn(),
        getByMission: vi.fn(),
        create: vi.fn(),
        accept: vi.fn(),
        reject: vi.fn(),
    },
}));

vi.mock("../../../services/skillService", () => ({
    default: {
        getAll: vi.fn(),
    },
}));

const publicMission = {
    id: 1,
    title: "Développement d'une application web",
    description: "Création d'une application avec React et Spring Boot.",
    location: "Paris",
    remote: true,
};

const mission = {
    ...publicMission,
    budget: 4000,
    status: "OPEN" as const,
    clientId: 2,
    skillIds: [1, 2],
};

const freelance = {
    id: 10,
    email: "freelance@test.com",
    role: "FREELANCE" as const,
};

const client = {
    id: 2,
    email: "client@test.com",
    role: "CLIENT" as const,
};

const application = {
    id: 100,
    missionId: 1,
    freelanceId: 10,
    coverLetter: "Je suis très intéressé par cette mission.",
    proposedPrice: 3500,
    status: "PENDING" as const,
};

function renderPage(authenticated = false) {
    if (authenticated) {
        sessionStorage.setItem("authorization", "Basic test-token");
    }

    const queryClient = new QueryClient({
        defaultOptions: {
            queries: {
                retry: false,
                gcTime: 0,
            },
        },
    });

    return render(
        <QueryClientProvider client={queryClient}>
            <MemoryRouter initialEntries={["/missions/1"]}>
                <Routes>
                    <Route
                        path="/missions/:id"
                        element={<MissionDetailsPage />}
                    />
                    <Route
                        path="/missions"
                        element={<p>Liste des missions</p>}
                    />
                </Routes>
            </MemoryRouter>
        </QueryClientProvider>
    );
}

beforeEach(() => {
    vi.resetAllMocks();
    sessionStorage.clear();

    vi.mocked(skillService.getAll).mockResolvedValue([]);

    vi.mocked(applicationService.getAll).mockResolvedValue([]);
    vi.mocked(applicationService.getByMission).mockResolvedValue([]);

    vi.mocked(applicationService.create).mockResolvedValue({} as never);
    vi.mocked(applicationService.accept).mockResolvedValue({} as never);
    vi.mocked(applicationService.reject).mockResolvedValue({} as never);

    vi.mocked(missionService.update).mockResolvedValue(mission as never);
    vi.mocked(missionService.deleteMission).mockResolvedValue(undefined as never);
});

describe("MissionDetailsPage", () => {

    // VISITEUR

    it("affiche les détails publics d'une mission", async () => {
        vi.mocked(missionService.getPublicAll).mockResolvedValue([
            publicMission,
        ] as never);

        renderPage();

        expect(
            await screen.findByRole("heading", {
                name: "Développement d'une application web",
            })
        ).toBeInTheDocument();

        expect(screen.getByText("Paris")).toBeInTheDocument();
        expect(screen.getByText("Télétravail")).toBeInTheDocument();

        expect(
            screen.getByRole("link", { name: "Se connecter" })
        ).toBeInTheDocument();

        expect(
            screen.queryByRole("heading", {
                name: "Candidater à cette mission",
            })
        ).not.toBeInTheDocument();
    });

    it("affiche un message si la mission publique n'existe pas", async () => {
        vi.mocked(missionService.getPublicAll).mockResolvedValue([]);

        renderPage();

        expect(
            await screen.findByText(
                "Impossible de récupérer cette mission."
            )
        ).toBeInTheDocument();

        expect(
            screen.getByRole("link", { name: "Retour aux missions" })
        ).toBeInTheDocument();
    });

    // FREELANCE

    it("affiche le formulaire de candidature pour un freelance", async () => {
        vi.mocked(authService.getCurrentUser).mockResolvedValue(
            freelance as never
        );

        vi.mocked(missionService.getById).mockResolvedValue(
            mission as never
        );

        renderPage(true);

        expect(
            await screen.findByRole("heading", {
                name: "Candidater à cette mission",
            })
        ).toBeInTheDocument();

        expect(
            screen.getByLabelText("Lettre de motivation")
        ).toBeInTheDocument();

        expect(
            screen.getByLabelText("Prix proposé (€)")
        ).toBeInTheDocument();

        expect(
            screen.getByRole("button", {
                name: "Envoyer ma candidature",
            })
        ).toBeInTheDocument();
    });

    it("permet à un freelance d'envoyer une candidature", async () => {
        const user = userEvent.setup();

        vi.mocked(authService.getCurrentUser).mockResolvedValue(
            freelance as never
        );

        vi.mocked(missionService.getById).mockResolvedValue(
            mission as never
        );

        renderPage(true);

        await screen.findByRole("heading", {
            name: "Candidater à cette mission",
        });

        await user.type(
            screen.getByLabelText("Lettre de motivation"),
            "Je suis très intéressé par cette mission."
        );

        await user.type(
            screen.getByLabelText("Prix proposé (€)"),
            "3500"
        );

        await user.click(
            screen.getByRole("button", {
                name: "Envoyer ma candidature",
            })
        );

        await waitFor(() => {
            expect(applicationService.create).toHaveBeenCalledWith({
                missionId: 1,
                coverLetter: "Je suis très intéressé par cette mission.",
                proposedPrice: 3500,
            },
            expect.anything());
        });

        expect(
            await screen.findByText(
                "Votre candidature a bien été envoyée."
            )
        ).toBeInTheDocument();
    });

    it("indique au freelance qu'il a déjà candidaté", async () => {
        vi.mocked(authService.getCurrentUser).mockResolvedValue(
            freelance as never
        );

        vi.mocked(missionService.getById).mockResolvedValue(
            mission as never
        );

        vi.mocked(applicationService.getAll).mockResolvedValue([
            application,
        ] as never);

        renderPage(true);

        expect(
            await screen.findByText(
                "Vous avez déjà candidaté à cette mission."
            )
        ).toBeInTheDocument();

        expect(
            screen.queryByLabelText("Lettre de motivation")
        ).not.toBeInTheDocument();
    });

    it("empêche de candidater à une mission qui n'est plus ouverte", async () => {
        vi.mocked(authService.getCurrentUser).mockResolvedValue(
            freelance as never
        );

        vi.mocked(missionService.getById).mockResolvedValue({
            ...mission,
            status: "CLOSED",
        } as never);

        renderPage(true);

        expect(
            await screen.findByText(
                "Cette mission n'accepte plus de candidatures."
            )
        ).toBeInTheDocument();

        expect(
            screen.queryByLabelText("Lettre de motivation")
        ).not.toBeInTheDocument();
    });

    // CLIENT

    it("affiche les candidatures reçues au propriétaire de la mission", async () => {
        vi.mocked(authService.getCurrentUser).mockResolvedValue(
            client as never
        );

        vi.mocked(missionService.getById).mockResolvedValue(
            mission as never
        );

        vi.mocked(applicationService.getByMission).mockResolvedValue([
            application,
        ] as never);

        renderPage(true);

        expect(
            await screen.findByRole("heading", {
                name: "Gestion de la mission",
            })
        ).toBeInTheDocument();

        expect(
            await screen.findByRole("heading", {
                name: "Candidatures reçues",
            })
        ).toBeInTheDocument();

        expect(
            screen.getByText("Candidat #10")
        ).toBeInTheDocument();

        expect(
            screen.getByText("Je suis très intéressé par cette mission.")
        ).toBeInTheDocument();

        expect(
            screen.getByRole("button", { name: "Accepter" })
        ).toBeInTheDocument();

        expect(
            screen.getByRole("button", { name: "Refuser" })
        ).toBeInTheDocument();
    });

    it("permet au client d'accepter une candidature", async () => {
        const user = userEvent.setup();

        vi.mocked(authService.getCurrentUser).mockResolvedValue(
            client as never
        );

        vi.mocked(missionService.getById).mockResolvedValue(
            mission as never
        );

        vi.mocked(applicationService.getByMission).mockResolvedValue([
            application,
        ] as never);

        renderPage(true);

        await user.click(
            await screen.findByRole("button", { name: "Accepter" })
        );

        await waitFor(() => {
            expect(applicationService.accept).toHaveBeenCalledWith(100, expect.anything());
        });
    });

    it("permet au client de refuser une candidature", async () => {
        const user = userEvent.setup();

        vi.mocked(authService.getCurrentUser).mockResolvedValue(
            client as never
        );

        vi.mocked(missionService.getById).mockResolvedValue(
            mission as never
        );

        vi.mocked(applicationService.getByMission).mockResolvedValue([
            application,
        ] as never);

        renderPage(true);

        await user.click(
            await screen.findByRole("button", { name: "Refuser" })
        );

        await waitFor(() => {
            expect(applicationService.reject).toHaveBeenCalledWith(100, expect.anything());
        });
    });

    it("n'affiche pas les actions de gestion à un autre client", async () => {
        vi.mocked(authService.getCurrentUser).mockResolvedValue({
            ...client,
            id: 99,
        } as never);

        vi.mocked(missionService.getById).mockResolvedValue(
            mission as never
        );

        renderPage(true);

        expect(
            await screen.findByRole("heading", {
                name: "Développement d'une application web",
            })
        ).toBeInTheDocument();

        expect(
            screen.queryByRole("heading", {
                name: "Gestion de la mission",
            })
        ).not.toBeInTheDocument();

        expect(applicationService.getByMission).not.toHaveBeenCalled();
    });

    // ERREURS

    it("affiche un message si la récupération de la mission échoue", async () => {
        vi.mocked(missionService.getPublicAll).mockRejectedValue(
            new Error("Erreur serveur")
        );

        renderPage();

        expect(
            await screen.findByText(
                "Impossible de récupérer cette mission."
            )
        ).toBeInTheDocument();
    });
});
