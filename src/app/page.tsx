"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";
import {
  AlertCircle,
  ArrowDownUp,
  Check,
  ChevronRight,
  CircleHelp,
  LoaderCircle,
  Pencil,
  Plus,
  Printer,
  RefreshCw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import Link from "next/link";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  createPrinter,
  deletePrinter,
  listPrinters,
  type Printer as PrinterRecord,
  type PrinterInput,
  updatePrinter,
} from "@/lib/printers-api";

type Notice = { kind: "success" | "error"; message: string };
type ConnectionStatus = "loading" | "connected" | "error";

const emptyForm: PrinterInput = { marca: "", modelo: "" };

export default function Home() {
  const [printers, setPrinters] = useState<PrinterRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [connectionStatus, setConnectionStatus] =
    useState<ConnectionStatus>("loading");
  const [query, setQuery] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingPrinter, setEditingPrinter] = useState<PrinterRecord | null>(
    null,
  );
  const [form, setForm] = useState<PrinterInput>(emptyForm);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<PrinterRecord | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);

  const refreshPrinters = useCallback(async () => {
    setRefreshing(true);
    try {
      const results = await listPrinters();
      setPrinters(results);
      setConnectionStatus("connected");
      setNotice(null);
    } catch (error) {
      setConnectionStatus("error");
      setNotice({
        kind: "error",
        message:
          error instanceof Error
            ? error.message
            : "Não foi possível carregar as impressoras.",
      });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    void listPrinters()
      .then((results) => {
        if (!active) return;
        setPrinters(results);
        setConnectionStatus("connected");
        setNotice(null);
      })
      .catch((error: unknown) => {
        if (!active) return;
        setConnectionStatus("error");
        setNotice({
          kind: "error",
          message:
            error instanceof Error
              ? error.message
              : "Não foi possível carregar as impressoras.",
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const filteredPrinters = useMemo(() => {
    const term = query.trim().toLocaleLowerCase("pt-BR");
    if (!term) return printers;
    return printers.filter((printer) =>
      `${printer.id} ${printer.marca} ${printer.modelo}`
        .toLocaleLowerCase("pt-BR")
        .includes(term),
    );
  }, [printers, query]);

  const brandCount = useMemo(
    () =>
      new Set(
        printers.map((printer) => printer.marca.toLocaleLowerCase("pt-BR")),
      ).size,
    [printers],
  );

  function openCreateDialog() {
    setEditingPrinter(null);
    setForm(emptyForm);
    setFormError(null);
    setNotice(null);
    setDialogOpen(true);
  }

  function openEditDialog(printer: PrinterRecord) {
    setEditingPrinter(printer);
    setForm({ marca: printer.marca, modelo: printer.modelo });
    setFormError(null);
    setNotice(null);
    setDialogOpen(true);
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const input = {
      marca: form.marca.trim(),
      modelo: form.modelo.trim(),
    };
    if (!input.marca || !input.modelo) {
      setFormError("Preencha a marca e o modelo.");
      return;
    }

    setSaving(true);
    setFormError(null);
    try {
      if (editingPrinter) {
        const updated = await updatePrinter(editingPrinter.id, input);
        setConnectionStatus("connected");
        setPrinters((current) =>
          current.map((printer) =>
            printer.id === updated.id ? updated : printer,
          ),
        );
        setNotice({ kind: "success", message: "Impressora atualizada." });
      } else {
        const created = await createPrinter(input);
        setConnectionStatus("connected");
        setPrinters((current) => [created, ...current]);
        setNotice({ kind: "success", message: "Impressora cadastrada." });
      }
      setDialogOpen(false);
    } catch (error) {
      setConnectionStatus("error");
      setFormError(
        error instanceof Error
          ? error.message
          : "Não foi possível salvar a impressora.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    setNotice(null);
    try {
      await deletePrinter(deleteTarget.id);
      setConnectionStatus("connected");
      setPrinters((current) =>
        current.filter((printer) => printer.id !== deleteTarget.id),
      );
      setDeleteTarget(null);
      setNotice({ kind: "success", message: "Impressora removida." });
    } catch (error) {
      setConnectionStatus("error");
      setDeleteTarget(null);
      setNotice({
        kind: "error",
        message:
          error instanceof Error
            ? error.message
            : "Não foi possível remover a impressora.",
      });
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#f7f8fa] text-slate-950">
      <header className="border-b border-slate-200/80 bg-white">
        <div className="mx-auto flex h-[72px] max-w-[1440px] items-center justify-between px-5 sm:px-8 lg:px-12">
          <Link
            href="/"
            className="flex items-center gap-3"
            aria-label="Printroom início"
          >
            <span className="flex size-10 items-center justify-center rounded-xl bg-[#132b3a] text-[#c5f56a]">
              <Printer className="size-5" strokeWidth={2.2} />
            </span>
            <span className="text-[17px] font-semibold tracking-[-0.04em]">
              printroom<span className="text-[#8ba05d]">.</span>
            </span>
          </Link>
          <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600">
            <span className="relative flex size-2">
              {connectionStatus === "connected" && (
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-50" />
              )}
              <span
                className={`relative inline-flex size-2 rounded-full ${
                  connectionStatus === "connected"
                    ? "bg-emerald-500"
                    : connectionStatus === "error"
                      ? "bg-red-500"
                      : "bg-amber-400"
                }`}
              />
            </span>
            {connectionStatus === "connected"
              ? "API conectada"
              : connectionStatus === "error"
                ? "API indisponível"
                : "Conectando à API"}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1440px] px-5 pb-16 pt-9 sm:px-8 sm:pt-12 lg:px-12">
        <div className="mb-9 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
              <span>Workspace</span>
              <ChevronRight className="size-3.5" />
              <span className="text-slate-900">Inventário</span>
            </div>
            <h1 className="text-3xl font-semibold tracking-[-0.055em] sm:text-[40px]">
              Suas impressoras
            </h1>
            <p className="mt-2 text-sm text-slate-500 sm:text-base">
              Acompanhe e gerencie todos os seus equipamentos em um só lugar.
            </p>
          </div>
          <Button
            onClick={openCreateDialog}
            className="h-11 rounded-xl bg-[#183a43] px-4 text-sm font-semibold text-white shadow-sm hover:bg-[#244e57]"
          >
            <Plus className="size-4" />
            Nova impressora
          </Button>
        </div>

        <section className="mb-7 grid gap-4 sm:grid-cols-2">
          <div className="relative overflow-hidden rounded-2xl bg-[#16343b] p-5 text-white sm:p-6">
            <div className="absolute -right-7 -top-14 size-44 rounded-full border border-white/10" />
            <div className="absolute -right-1 -top-8 size-32 rounded-full border border-white/10" />
            <div className="relative flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-white/65">
                  Equipamentos cadastrados
                </p>
                <p className="mt-3 text-4xl font-semibold tracking-[-0.06em]">
                  {loading ? "—" : printers.length.toString().padStart(2, "0")}
                </p>
              </div>
              <span className="flex size-12 items-center justify-center rounded-2xl bg-white/10 text-[#d0f58a]">
                <Printer className="size-5" />
              </span>
            </div>
            <p className="relative mt-5 text-xs text-white/55">
              Total de impressoras no inventário
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">
                  Marcas diferentes
                </p>
                <p className="mt-3 text-4xl font-semibold tracking-[-0.06em] text-slate-900">
                  {loading ? "—" : brandCount.toString().padStart(2, "0")}
                </p>
              </div>
              <span className="flex size-12 items-center justify-center rounded-2xl bg-[#f1f5e9] text-[#627d3e]">
                <ArrowDownUp className="size-5" />
              </span>
            </div>
            <p className="mt-5 text-xs text-slate-400">
              Fabricantes representados na sua lista
            </p>
          </div>
        </section>

        {notice && (
          <div
            className={`mb-5 flex items-start gap-3 rounded-xl border px-4 py-3 text-sm ${
              notice.kind === "error"
                ? "border-red-200 bg-red-50 text-red-800"
                : "border-emerald-200 bg-emerald-50 text-emerald-800"
            }`}
            role={notice.kind === "error" ? "alert" : "status"}
          >
            {notice.kind === "error" ? (
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
            ) : (
              <Check className="mt-0.5 size-4 shrink-0" />
            )}
            <span className="min-w-0 flex-1">{notice.message}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="rounded p-0.5 opacity-70 transition hover:opacity-100"
              aria-label="Fechar mensagem"
            >
              <X className="size-4" />
            </button>
          </div>
        )}

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_2px_10px_rgba(15,23,42,0.025)]">
          <div className="flex flex-col gap-4 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-5">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-semibold tracking-tight">
                  Inventário
                </h2>
                <Badge
                  variant="secondary"
                  className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600"
                >
                  {loading ? "…" : printers.length}
                </Badge>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Consulte, edite ou remova um equipamento.
              </p>
            </div>
            <div className="flex gap-2">
              <div className="relative min-w-0 flex-1 sm:w-64 sm:flex-none">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                <Input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Buscar impressora..."
                  aria-label="Buscar impressora"
                  className="h-10 rounded-xl border-slate-200 pl-9 text-sm shadow-none placeholder:text-slate-400 focus-visible:border-[#5e7d59] focus-visible:ring-[#5e7d59]/20"
                />
              </div>
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={() => void refreshPrinters()}
                disabled={refreshing}
                aria-label="Atualizar lista"
                className="size-10 rounded-xl border-slate-200 text-slate-600"
              >
                <RefreshCw
                  className={`size-4 ${refreshing ? "animate-spin" : ""}`}
                />
              </Button>
            </div>
          </div>

          <Table>
            <TableHeader>
              <TableRow className="border-slate-100 hover:bg-transparent">
                <TableHead className="h-11 pl-6 text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-400">
                  Impressora
                </TableHead>
                <TableHead className="h-11 text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-400">
                  Marca
                </TableHead>
                <TableHead className="h-11 text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-400">
                  Modelo
                </TableHead>
                <TableHead className="h-11 pr-6 text-right text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-400">
                  Ações
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                Array.from({ length: 3 }, (_, index) => (
                  <TableRow key={index} className="border-slate-100">
                    <TableCell colSpan={4} className="px-6 py-5">
                      <div className="h-5 w-full animate-pulse rounded-md bg-slate-100" />
                    </TableCell>
                  </TableRow>
                ))
              ) : filteredPrinters.length > 0 ? (
                filteredPrinters.map((printer, index) => (
                  <TableRow
                    key={printer.id}
                    className="border-slate-100 transition-colors hover:bg-slate-50/70"
                  >
                    <TableCell className="py-4 pl-6">
                      <div className="flex items-center gap-3">
                        <span
                          className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${
                            index % 3 === 0
                              ? "bg-[#f0f5e8] text-[#5b7540]"
                              : index % 3 === 1
                                ? "bg-[#edf3f5] text-[#52727d]"
                                : "bg-[#f5f0e9] text-[#8b6a43]"
                          }`}
                        >
                          <Printer className="size-[18px]" />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-medium text-slate-800">
                            {printer.marca} {printer.modelo}
                          </p>
                          <p className="mt-0.5 max-w-32 truncate font-mono text-[11px] text-slate-400 sm:max-w-48">
                            ID {printer.id}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-slate-600">
                      {printer.marca}
                    </TableCell>
                    <TableCell className="text-sm text-slate-600">
                      {printer.modelo}
                    </TableCell>
                    <TableCell className="pr-6">
                      <div className="flex justify-end gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => openEditDialog(printer)}
                          aria-label={`Editar ${printer.marca} ${printer.modelo}`}
                          className="size-9 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                        >
                          <Pencil className="size-4" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => setDeleteTarget(printer)}
                          aria-label={`Excluir ${printer.marca} ${printer.modelo}`}
                          className="size-9 rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={4} className="px-6 py-16 text-center">
                    <span className="mx-auto mb-4 flex size-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                      {query ? (
                        <Search className="size-5" />
                      ) : (
                        <Printer className="size-5" />
                      )}
                    </span>
                    <p className="font-medium text-slate-800">
                      {query
                        ? "Nenhuma impressora encontrada"
                        : "Seu inventário está vazio"}
                    </p>
                    <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500">
                      {query
                        ? "Tente buscar usando outra marca, modelo ou identificador."
                        : "Cadastre sua primeira impressora para começar a organizar seus equipamentos."}
                    </p>
                    {!query && (
                      <Button
                        onClick={openCreateDialog}
                        variant="outline"
                        className="mt-5 h-9 rounded-lg border-slate-200"
                      >
                        <Plus className="size-4" />
                        Cadastrar impressora
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
          <div className="flex flex-col gap-2 border-t border-slate-100 px-5 py-3 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <span>
              Exibindo {loading ? "—" : filteredPrinters.length} de{" "}
              {loading ? "—" : printers.length} impressoras
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CircleHelp className="size-3.5" />
              Dados sincronizados com MockAPI
            </span>
          </div>
        </section>

        <footer className="mt-8 flex flex-col justify-between gap-2 text-xs text-slate-400 sm:flex-row sm:items-center">
          <span>Printroom · Gestão simples, impressão sem complicação.</span>
          <span>Seus dados são atualizados em tempo real.</span>
        </footer>
      </main>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="gap-0 overflow-hidden rounded-2xl border-slate-200 p-0 sm:max-w-md">
          <DialogHeader className="border-b border-slate-100 px-6 py-5">
            <div className="mb-3 flex size-10 items-center justify-center rounded-xl bg-[#edf4e5] text-[#59743b]">
              {editingPrinter ? (
                <Pencil className="size-[18px]" />
              ) : (
                <Printer className="size-[18px]" />
              )}
            </div>
            <DialogTitle className="text-lg font-semibold tracking-tight">
              {editingPrinter ? "Editar impressora" : "Nova impressora"}
            </DialogTitle>
            <DialogDescription>
              {editingPrinter
                ? "Atualize os dados do equipamento."
                : "Adicione os dados da impressora ao seu inventário."}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave}>
            {formError && (
              <p
                className="mx-6 mt-5 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
                role="alert"
              >
                {formError}
              </p>
            )}
            <div className="space-y-5 px-6 py-5">
              <div className="space-y-2">
                <Label htmlFor="marca" className="text-sm font-medium">
                  Marca
                </Label>
                <Input
                  id="marca"
                  name="marca"
                  value={form.marca}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      marca: event.target.value,
                    }))
                  }
                  placeholder="Ex.: HP, Epson, Canon"
                  maxLength={80}
                  required
                  autoFocus
                  disabled={saving}
                  className="h-11 rounded-xl border-slate-200 focus-visible:border-[#5e7d59] focus-visible:ring-[#5e7d59]/20"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="modelo" className="text-sm font-medium">
                  Modelo
                </Label>
                <Input
                  id="modelo"
                  name="modelo"
                  value={form.modelo}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      modelo: event.target.value,
                    }))
                  }
                  placeholder="Ex.: EcoTank L3250"
                  maxLength={100}
                  required
                  disabled={saving}
                  className="h-11 rounded-xl border-slate-200 focus-visible:border-[#5e7d59] focus-visible:ring-[#5e7d59]/20"
                />
              </div>
            </div>
            <DialogFooter className="border-slate-100 bg-slate-50/70 px-6 py-4">
              <Button
                type="button"
                variant="outline"
                disabled={saving}
                onClick={() => setDialogOpen(false)}
                className="h-10 rounded-xl border-slate-200"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={saving}
                className="h-10 rounded-xl bg-[#183a43] px-4 text-white hover:bg-[#244e57]"
              >
                {saving && <LoaderCircle className="size-4 animate-spin" />}
                {saving
                  ? "Salvando..."
                  : editingPrinter
                    ? "Salvar alterações"
                    : "Cadastrar"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open && !deleting) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent className="rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir impressora?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação não pode ser desfeita.{" "}
              {deleteTarget && (
                <>
                  <span className="font-medium text-slate-700">
                    {deleteTarget.marca} {deleteTarget.modelo}
                  </span>{" "}
                  será removida do inventário.
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              disabled={deleting}
              onClick={(event) => {
                event.preventDefault();
                void handleDelete();
              }}
              className="bg-red-600 text-white hover:bg-red-700"
            >
              {deleting && <LoaderCircle className="size-4 animate-spin" />}
              {deleting ? "Excluindo..." : "Excluir impressora"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
