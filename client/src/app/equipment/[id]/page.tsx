"use client";
import Image from "next/image";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Heart, MapPin, ShieldCheck, CalendarDays } from "lucide-react";
import { motion } from "framer-motion";
import { authClient } from "@/lib/auth-client";
import { API_URL, getApiToken } from "@/lib/api";
export default function EquipmentDetails() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const [item, setItem] = useState<any>(null);
  const [favorite, setFavorite] = useState(false);
  const [modal, setModal] = useState(false);
  const [paying, setPaying] = useState(false);
  const [form, setForm] = useState({
    startDate: "",
    endDate: "",
    quantity: 1,
    contactNumber: "",
    deliveryAddress: "",
    notes: "",
  });
  useEffect(() => {
    if (!isPending && !session) {
      router.replace(`/login?callbackURL=/equipment/${id}`);
      return;
    }
    if (session)
      getApiToken()
        .then(async (token) => {
          const [equipmentResponse, favoriteResponse] = await Promise.all([
            fetch(`${API_URL}/equipment/${id}`, {
              headers: { Authorization: `Bearer ${token}` },
            }),
            fetch(`${API_URL}/favorites`, {
              headers: { Authorization: `Bearer ${token}` },
            }),
          ]);
          const equipmentData = await equipmentResponse.json();
          if (!equipmentResponse.ok)
            throw new Error(
              equipmentData.message || "Unable to load equipment",
            );
          setItem(equipmentData.item);
          if (favoriteResponse.ok) {
            const favorites = await favoriteResponse.json();
            setFavorite(
              (favorites.favorites || []).some(
                (row: any) => String(row.equipment?._id) === String(id),
              ),
            );
          }
        })
        .catch((e) => toast.error(e.message || "Unable to load equipment"));
  }, [id, session, isPending, router]);
  async function token() {
    if (!session) {
      router.push(`/login?callbackURL=/equipment/${id}`);
      throw new Error("Please sign in");
    }
    return getApiToken();
  }
  async function toggleFavorite() {
    try {
      const t = await token();
      await fetch(`${API_URL}/favorites/${id}`, {
        method: favorite ? "DELETE" : "POST",
        headers: { Authorization: `Bearer ${t}` },
      });
      setFavorite(!favorite);
      toast.success(favorite ? "Removed from favorites" : "Added to favorites");
    } catch (e: any) {
      toast.error(e.message);
    }
  }
  async function book(e: React.FormEvent) {
    e.preventDefault();
    if (paying) return;
    setPaying(true);
    try {
      const t = await token();
      const r = await fetch(`${API_URL}/payments/checkout`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${t}`,
        },
        body: JSON.stringify({ equipmentId: id, ...form }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.message);
      window.location.href = d.url;
    } catch (e: any) {
      toast.error(e.message || "Unable to start checkout");
      setPaying(false);
    }
  }
  if (!item)
    return (
      <div className="container py-28 text-center text-gray-500">
        Loading equipment details…
      </div>
    );
  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="container py-12"
    >
      <div className="grid gap-8 lg:grid-cols-[1.15fr_.85fr]">
        <div>
          <div className="relative h-[360px] overflow-hidden rounded-3xl border border-white/10 sm:h-[500px]">
            <Image
              src={item.image}
              alt={item.title}
              fill
              unoptimized
              className="object-cover"
            />
          </div>
          <div className="mt-7">
            <span className="pill">{item.category}</span>
            <h1 className="mt-4 text-4xl font-black">{item.title}</h1>
            <p className="mt-3 leading-7 text-gray-400">{item.description}</p>
            <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {[
                ["Rental type", item.rentalType],
                ["Condition", item.condition],
                ["Brand / model", `${item.brand || "—"} ${item.model || ""}`],
                ["Available units", item.availableQuantity],
                ["Location", item.location],
                ["Listing status", item.status],
              ].map(([k, v]) => (
                <div key={k} className="glass rounded-xl p-4">
                  <p className="text-xs text-gray-500">{k}</p>
                  <b className="mt-2 block text-sm">{v}</b>
                </div>
              ))}
            </div>
            <h2 className="mt-9 text-xl font-bold">
              Rental terms & conditions
            </h2>
            <p className="mt-3 whitespace-pre-line text-sm leading-7 text-gray-400">
              {item.terms ||
                "Please handle equipment responsibly and return it in the condition received. Any damage or late return may incur additional charges."}
            </p>
          </div>
        </div>
        <aside className="h-fit glass rounded-3xl p-7 lg:sticky lg:top-28">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-500">Rental price</p>
              <p className="mt-1 text-3xl font-black text-orange-300">
                ৳{item.price?.toLocaleString()}
                <span className="text-sm font-normal text-gray-500">
                  {" "}
                  / {item.rentalType}
                </span>
              </p>
            </div>
            <button
              onClick={toggleFavorite}
              className="btn-ghost"
              aria-label="Toggle favorite"
            >
              <Heart
                size={19}
                className={favorite ? "fill-orange-400 text-orange-400" : ""}
              />
            </button>
          </div>
          <div className="my-6 space-y-3 border-y border-white/10 py-5 text-sm text-gray-400">
            <p>
              <MapPin className="mr-2 inline text-orange-400" size={16} />
              {item.location}
            </p>
            <p>
              <ShieldCheck className="mr-2 inline text-orange-400" size={16} />
              Owner: {item.owner?.name || "Verified equipment owner"}
            </p>
            <p>
              <CalendarDays className="mr-2 inline text-orange-400" size={16} />
              {item.availableQuantity} units currently listed
            </p>
          </div>
          <button
            onClick={() =>
              session
                ? setModal(true)
                : router.push(`/login?callbackURL=/equipment/${id}`)
            }
            className="btn-primary w-full"
          >
            Book this equipment
          </button>
          <p className="mt-4 text-center text-xs text-gray-600">
            Secure payment powered by Stripe
          </p>
        </aside>
      </div>
      {modal && (
        <div className="fixed inset-0 z-[70] grid place-items-center overflow-y-auto bg-black/75 p-4">
          <form
            onSubmit={book}
            className="glass my-8 w-full max-w-xl rounded-3xl p-7"
          >
            <div className="flex justify-between">
              <div>
                <p className="eyebrow">Rental request</p>
                <h2 className="mt-2 text-2xl font-black">Book equipment</h2>
              </div>
              <button
                type="button"
                onClick={() => setModal(false)}
                className="btn-ghost"
              >
                ✕
              </button>
            </div>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              {[
                ["Rental start", "startDate", "date"],
                ["Rental end", "endDate", "date"],
                ["Quantity", "quantity", "number"],
                ["Contact number", "contactNumber", "tel"],
              ].map(([label, key, type]) => (
                <label key={key} className="text-sm">
                  {label}
                  <input
                    className="field mt-2"
                    type={type}
                    min={type === "number" ? 1 : undefined}
                    required
                    value={(form as any)[key]}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        [key]:
                          type === "number"
                            ? Number(e.target.value)
                            : e.target.value,
                      })
                    }
                  />
                </label>
              ))}
              <label className="text-sm sm:col-span-2">
                Delivery address
                <input
                  className="field mt-2"
                  required
                  value={form.deliveryAddress}
                  onChange={(e) =>
                    setForm({ ...form, deliveryAddress: e.target.value })
                  }
                />
              </label>
              <label className="text-sm sm:col-span-2">
                Additional notes
                <textarea
                  className="field mt-2"
                  rows={3}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                />
              </label>
            </div>
            <button disabled={paying} className="btn-primary mt-6 w-full">
              {paying
                ? "Redirecting to secure checkout…"
                : "Continue to secure payment"}
            </button>
          </form>
        </div>
      )}
    </motion.div>
  );
}
