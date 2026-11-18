// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App";
import { ThemeProvider } from "./contexts/ThemeContext";

class MockEventSource {
  static instances: MockEventSource[] = [];

  onopen: (() => void) | null = null;
  onerror: (() => void) | null = null;
  onmessage: ((event: MessageEvent<string>) => void) | null = null;
  close = vi.fn();
  readonly url: string;

  constructor(url: string) {
    this.url = url;
    MockEventSource.instances.push(this);
  }

  emitOpen() {
    this.onopen?.();
  }

  emitError() {
    this.onerror?.();
  }

  emitTitle(streamTitle: string) {
    this.onmessage?.({ data: JSON.stringify({ streamTitle }) } as MessageEvent<string>);
  }
}

function renderApp() {
  return render(
    <ThemeProvider>
      <App />
    </ThemeProvider>
  );
}

describe("radio player flows", () => {
  beforeEach(() => {
    MockEventSource.instances = [];
    vi.stubGlobal("EventSource", MockEventSource);
    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
  });

  afterEach(() => {
    cleanup();
    localStorage.clear();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("shows one connection warning while SSE retries, then confirms recovery", () => {
    renderApp();
    fireEvent.click(screen.getByRole("button", { name: "Reproduzir" }));
    const source = MockEventSource.instances[0];
    expect(source).toBeDefined();

    act(() => source.emitOpen());
    act(() => {
      source.emitError();
      source.emitError();
      source.emitError();
    });

    expect(
      screen.getAllByText("Erro ao conectar com a rádio. Tentando novamente...")
    ).toHaveLength(1);

    act(() => source.emitOpen());
    expect(screen.getByText("Conexão com a rádio restabelecida")).toBeTruthy();
  });

  it("adds a parsed track to history once when SSE repeats its title", async () => {
    renderApp();
    fireEvent.click(screen.getByRole("button", { name: "Reproduzir" }));
    const source = MockEventSource.instances[0];
    const title = "Artista Exemplo - Faixa Exemplo - Versão ao Vivo";

    act(() => source.emitTitle(title));
    fireEvent.click(screen.getByRole("button", { name: "Abrir histórico" }));

    expect(await screen.findByRole("dialog", { name: "Histórico de Músicas" })).toBeTruthy();
    expect(screen.getByText("Faixa Exemplo - Versão ao Vivo")).toBeTruthy();

    act(() => source.emitTitle(title));
    expect(screen.getAllByText("Faixa Exemplo - Versão ao Vivo")).toHaveLength(1);
  });
});
