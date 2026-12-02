export type Printer = {
  id: string;
  marca: string;
  modelo: string;
};

export type PrinterInput = Pick<Printer, "marca" | "modelo">;

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL ??
  "https://6b109c2b1d9340df4e95d0a8.mockapi.io/impressoras"
).replace(/\/+$/, "");

function isPrinter(value: unknown): value is Printer {
  if (typeof value !== "object" || value === null) return false;
  const printer = value as Record<string, unknown>;
  return (
    typeof printer.id === "string" &&
    typeof printer.marca === "string" &&
    typeof printer.modelo === "string"
  );
}

async function request<T>(path = "", init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...init?.headers,
    },
    cache: "no-store",
  });

  if (!response.ok) {
    const details = await response.text();
    throw new Error(
      details || `A API respondeu com o status ${response.status}.`,
    );
  }

  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export async function listPrinters(): Promise<Printer[]> {
  const printers: unknown = await request();
  if (!Array.isArray(printers) || !printers.every(isPrinter)) {
    throw new Error("A API retornou uma lista de impressoras inválida.");
  }
  return printers;
}

export async function createPrinter(input: PrinterInput): Promise<Printer> {
  const printer: unknown = await request("", {
    method: "POST",
    body: JSON.stringify(input),
  });
  if (!isPrinter(printer)) {
    throw new Error("A API não retornou a impressora criada.");
  }
  return printer;
}

export async function updatePrinter(
  id: string,
  input: PrinterInput,
): Promise<Printer> {
  const printer: unknown = await request(`/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: JSON.stringify(input),
  });
  if (!isPrinter(printer)) {
    throw new Error("A API não retornou a impressora atualizada.");
  }
  return printer;
}

export async function deletePrinter(id: string): Promise<void> {
  await request(`/${encodeURIComponent(id)}`, { method: "DELETE" });
}
