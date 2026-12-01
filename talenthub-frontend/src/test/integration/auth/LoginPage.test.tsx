
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import type {CurrentUser} from "../../../types/currentUser";
import LoginPage from "../../../pages/auth/LoginPage";
import api from "../../../services/api";
import authService from "../../../services/authService";

vi.mock("../../../services/api", () => ({
    default: {
        get: vi.fn(),
        defaults: {
            headers: {
                common: {},
            },
        },
    },
}));

vi.mock("../../../services/authService", () => ({
    default: {
        getCurrentUser: vi.fn(),
    },
}));

describe("LoginPage", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        sessionStorage.clear();
        delete api.defaults.headers.common.Authorization;
    });

    const renderLoginPage = () =>
        render(
            <MemoryRouter initialEntries={["/login"]}>
                <Routes>
                    <Route path="/login" element={<LoginPage />} />
                    <Route path="/missions" element={<p>Page missions</p>}/>
                </Routes>
            </MemoryRouter>
        );

    it("should display the login form", () => {
        renderLoginPage();

        expect(
            screen.getByText("Bienvenue sur TalentHub")
        ).toBeInTheDocument();

        expect(
            screen.getByLabelText(/adresse e-mail/i)
        ).toBeInTheDocument();

        expect(
            screen.getByLabelText(/mot de passe/i)
        ).toBeInTheDocument();

        expect(
            screen.getByRole("button", { name: /se connecter/i })
        ).toBeInTheDocument();
    });

    it("should login successfully and redirect to missions", async () => {
        const user = userEvent.setup();

        const currentUser: CurrentUser = {
            id: 1,
            email: "freelance@test.com",
            role: "FREELANCE",
        };

        vi.mocked(api.get).mockResolvedValueOnce({ data: [] } as never);
        vi.mocked(authService.getCurrentUser).mockResolvedValueOnce(
            currentUser
        );

        renderLoginPage();

        await user.type(
            screen.getByLabelText(/adresse e-mail/i),
            "freelance@test.com"
        );

        await user.type(
            screen.getByLabelText(/mot de passe/i),
            "password"
        );

        await user.click(
            screen.getByRole("button", { name: /se connecter/i })
        );

        await waitFor(() => {
            expect(api.get).toHaveBeenCalledWith(
                "/skills",
                expect.objectContaining({
                    auth: {
                        username: "freelance@test.com",
                        password: "password",
                    },
                })
            );
        });

        await waitFor(() => {
            expect(authService.getCurrentUser).toHaveBeenCalled();
            expect(
                screen.getByText("Page missions")
            ).toBeInTheDocument();
        });

        expect(sessionStorage.getItem("authorization")).toBeTruthy();

        expect(JSON.parse(
            sessionStorage.getItem("currentUser")!
        )).toEqual(currentUser);
    });

    it("should display an error when credentials are invalid", async () => {
        const user = userEvent.setup();

        const loginError = Object.assign(
            new Error("Unauthorized"),
            {
                isAxiosError: true,
                response: { status: 401 },
            }
        );

        vi.mocked(api.get).mockRejectedValueOnce(loginError);

        renderLoginPage();

        await user.type(
            screen.getByLabelText(/adresse e-mail/i),
            "wrong@test.com"
        );

        await user.type(
            screen.getByLabelText(/mot de passe/i),
            "wrongpassword"
        );

        await user.click(
            screen.getByRole("button", { name: /se connecter/i })
        );

        await waitFor(() => {
            expect(
                screen.getByText(/identifiants|incorrect|invalide/i)
            ).toBeInTheDocument();
        });

        expect(authService.getCurrentUser).not.toHaveBeenCalled();
        expect(
            screen.queryByText("Page missions")
        ).not.toBeInTheDocument();
    });

    it("should not submit when fields are empty", async () => {
        const user = userEvent.setup();

        renderLoginPage();

        await user.click(
            screen.getByRole("button", { name: /se connecter/i })
        );

        expect(api.get).not.toHaveBeenCalled();
        expect(authService.getCurrentUser).not.toHaveBeenCalled();
    });

    it("should display an error when server returns 500", async () => {
        const user = userEvent.setup();

        vi.mocked(api.get).mockRejectedValueOnce({
            response: { status: 500 },
            isAxiosError: true,
        });

        renderLoginPage();

        await user.type(
            screen.getByLabelText(/adresse e-mail/i),
            "freelance@test.com"
        );

        await user.type(
            screen.getByLabelText(/mot de passe/i),
            "password"
        );

        await user.click(
            screen.getByRole("button", { name: /se connecter/i })
        );

        await waitFor(() => {
            expect(
                screen.getByText(/erreur|serveur|réessayer/i)
            ).toBeInTheDocument();
        });

        expect(authService.getCurrentUser).not.toHaveBeenCalled();
    });

    it("should not authenticate when current user retrieval fails", async () => {
        const user = userEvent.setup();

        vi.mocked(api.get).mockResolvedValueOnce({ data: [] } as never);

        vi.mocked(authService.getCurrentUser).mockRejectedValueOnce(
            new Error("Unable to retrieve current user")
        );

        renderLoginPage();

        await user.type(
            screen.getByLabelText(/adresse e-mail/i),
            "freelance@test.com"
        );

        await user.type(
            screen.getByLabelText(/mot de passe/i),
            "password"
        );

        await user.click(
            screen.getByRole("button", { name: /se connecter/i })
        );

        await waitFor(() => {
            expect(
                screen.queryByText("Page missions")
            ).not.toBeInTheDocument();
        });

        expect(sessionStorage.getItem("currentUser")).toBeNull();
    });
});
