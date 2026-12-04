import { useContext, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  HiCheck,
  HiArrowRight,
  HiArrowLeft,
  HiOutlineTruck,
  HiOutlineLightningBolt,
  HiOutlineLockClosed,
} from "react-icons/hi";
import { ShopContext, currency, cbeBankDetails } from "../context/ShopContext";
import { placeOrderCOD, placeOrderChapa, placeOrderCBE, getAddresses, saveAddress } from "../api";
import { cldImage } from "../lib/cloudinary";
import { SHIPPING_METHODS, getShippingMethod } from "../lib/shipping";
import { LIMITS, addressError } from "../lib/validate";
import { variantText } from "../lib/productMeta";
import LocationPicker from "../components/LocationPicker"; // NEW

const STEPS = ["Shipping", "Payment", "Review"];

const Radio = ({ on }) => (
  <span
    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${
      on ? "border-primary" : "border-border"
    }`}
  >
    {on && <span className="h-2.5 w-2.5 rounded-full bg-primary" />}
  </span>
);

const optionClass = (selected) =>
  `flex w-full items-start gap-3 rounded-xl border p-4 text-left transition-all ${
    selected
      ? "border-primary bg-primaryLight/60 ring-2 ring-primary/15"
      : "border-border bg-white hover:border-primary/40"
  }`;

const Checkout = () => {
  // NEW: checkout only works with the lines ticked in the cart (selectedItems / selectedTotal),
  // and after an order only those lines are removed (clearOrdered).
  const { selectedItems, selectedTotal, clearOrdered, userId, paymentProviders, token, coupon, discount } =
    useContext(ShopContext);
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [method, setMethod] = useState(null);
  const [form, setForm] = useState({ name: "", phone: "", address: "", city: "Addis Ababa" });
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");
  const [cbeTxId, setCbeTxId] = useState("");
  const [cbeProof, setCbeProof] = useState(null);
  const [cbeProofPreview, setCbeProofPreview] = useState("");
  const [copied, setCopied] = useState(false);
  const [shippingId, setShippingId] = useState(SHIPPING_METHODS[0].id);
  const [addresses, setAddresses] = useState([]); // saved addresses from the profile
  const [selectedAddressId, setSelectedAddressId] = useState(null); // null = typing a new address
  const [saveNew, setSaveNew] = useState(true);
  const [pin, setPin] = useState(null); // NEW: exact map pin { lat, lng } or null

  // Set to true right before the cart is cleared after a successful order,
  // so the "empty cart → /cart" redirect below doesn't fight the success page.
  const orderDone = useRef(false);

  useEffect(() => {
    if (selectedItems.length === 0 && !orderDone.current) navigate("/cart", { replace: true });
  }, [selectedItems.length, navigate]);

  // Free the local preview file when it changes / page closes
  useEffect(() => {
    return () => {
      if (cbeProofPreview) URL.revokeObjectURL(cbeProofPreview);
    };
  }, [cbeProofPreview]);

  // Load the customer's saved addresses and pre-select the default one.
  useEffect(() => {
    if (!token || !userId) return;
    getAddresses()
      .then((d) => {
        if (!d.success || !Array.isArray(d.addresses)) return;
        setAddresses(d.addresses);
        const first = d.addresses.find((a) => a.isDefault) || d.addresses[0];
        if (first) {
          setSelectedAddressId(first.id);
          setForm((f) => ({ ...f, name: first.name, phone: first.phone, address: first.street, city: first.city }));
        }
      })
      .catch(() => {});
  }, [token, userId]);

  if (selectedItems.length === 0) return null;

  // Not logged in at all
  if (!token) {
    return (
      <div className="mx-auto max-w-md px-5 py-24 text-center">
        <div className="rounded-3xl border border-border bg-white p-10 shadow-card">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-primaryLight text-primary">
            <HiOutlineLockClosed size={26} />
          </div>
          <h2 className="mb-3 font-display text-2xl font-semibold text-ink">Sign in to checkout</h2>
          <p className="mb-6 text-sm text-stone">
            You need to be signed in to place an order. Your cart will be saved.
          </p>
          <Link to="/login" className="btn-rose">
            Sign in
          </Link>
          <p className="mt-4 text-xs text-stone">
            No account?{" "}
            <Link to="/login" className="font-medium text-primary underline">
              Create one — it's free
            </Link>
          </p>
        </div>
      </div>
    );
  }

  // Logged in as admin — admin accounts cannot place orders
  if (!userId) {
    return (
      <div className="mx-auto max-w-md px-5 py-24 text-center">
        <div className="rounded-3xl border border-border bg-white p-10 shadow-card">
          <h2 className="mb-3 font-display text-2xl font-semibold text-ink">
            Admin accounts can't place orders
          </h2>
          <p className="mb-6 text-sm text-stone">
            You're currently logged in as an admin. To place an order, please log out and sign in
            with a customer account.
          </p>
          <Link to="/login" className="btn-rose">
            Switch account
          </Link>
        </div>
      </div>
    );
  }

  const update = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const shipping = getShippingMethod(shippingId);
  const DELIVERY_FEE = shipping.fee;
  const total = selectedTotal - discount + DELIVERY_FEE;

  const pickAddress = (a) => {
    setSelectedAddressId(a.id);
    setForm((f) => ({ ...f, name: a.name, phone: a.phone, address: a.street, city: a.city }));
  };

  const pickNew = () => {
    setSelectedAddressId(null);
    setForm({ name: "", phone: "", address: "", city: "Addis Ababa" });
  };

  const handleCbeProofChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCbeProof(file);
    setCbeProofPreview(URL.createObjectURL(file));
  };

  const copyAccountNumber = async () => {
    try {
      await navigator.clipboard.writeText(cbeBankDetails.accountNumber);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard API may be unavailable — fail silently
    }
  };

  const goToPayment = () => {
    const problem = addressError({ name: form.name, phone: form.phone, street: form.address, city: form.city });
    if (problem) {
      setError(problem);
      return;
    }
    setError("");

    // Offer to remember a new address for next time (never blocks checkout).
    if (selectedAddressId === null && saveNew && addresses.length < 5) {
      saveAddress({
        name: form.name,
        phone: form.phone,
        street: form.address,
        city: form.city,
        isDefault: addresses.length === 0,
      })
        .then((d) => {
          if (d.success && Array.isArray(d.addresses) && d.addresses.length > 0) {
            setAddresses(d.addresses);
            setSelectedAddressId(d.addresses[d.addresses.length - 1].id);
          }
        })
        .catch(() => {});
    }

    setStep(2);
  };

  const finishOrder = (order) => {
    orderDone.current = true;
    clearOrdered();
    navigate("/order-success", { state: { order } });
  };

  const handleConfirm = async () => {
    setProcessing(true);
    setError("");
    try {
      const items = selectedItems.map(({ id, size, qty, product }) => ({
        id,
        name: product.name,
        price: product.price,
        image: Array.isArray(product.image) ? product.image[0] : product.image,
        size,
        quantity: qty,
      }));

      const address = {
        name: form.name,
        phone: form.phone,
        street: form.address,
        city: form.city,
        deliveryMethod: shipping.id,
        ...(pin ? { lat: pin.lat, lng: pin.lng } : {}), // NEW
      };
      const amount = selectedTotal - discount + DELIVERY_FEE;
      // Only the code is sent. The server works out the real discount itself.
      const couponCode = discount > 0 && coupon?.code ? coupon.code : "";

      if (method?.id === "chapa") {
        const data = await placeOrderChapa(userId, items, amount, address, couponCode);
        if (data.success && data.checkout_url) {
          orderDone.current = true;
          clearOrdered();
          window.location.href = data.checkout_url;
        } else {
          setError(data.message || "Failed to initialize payment");
        }
      } else if (method?.id === "cbe") {
        if (!cbeTxId.trim()) {
          setError("Please enter the transaction ID from your CBE transfer.");
          setProcessing(false);
          return;
        }
        if (!cbeProof) {
          setError("Please upload a screenshot of your bank transfer.");
          setProcessing(false);
          return;
        }

        const formData = new FormData();
        formData.append("items", JSON.stringify(items));
        formData.append("address", JSON.stringify(address));
        formData.append("amount", amount);
        formData.append("couponCode", couponCode);
        formData.append("txId", cbeTxId.trim());
        formData.append("txProof", cbeProof);

        const data = await placeOrderCBE(formData);
        if (data.success) {
          finishOrder(data.order);
        } else {
          setError(data.message || "Failed to submit order for verification");
        }
      } else {
        const data = await placeOrderCOD(userId, items, amount, address, couponCode);
        if (data.success) {
          finishOrder(data.order);
        } else {
          setError(data.message || "Failed to place order");
        }
      }
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setProcessing(false);
    }
  };

  const label = "mb-1.5 block text-xs font-medium text-stone";
  const card = "rounded-2xl border border-border bg-white p-5 shadow-card";

  return (
    <div className="mx-auto max-w-6xl px-5 py-8 md:px-8 md:py-10">
      <h1 className="mb-8 font-display text-3xl font-medium text-ink md:text-4xl">Checkout</h1>

      {/* Steps */}
      <div className="mb-10 flex items-center justify-center md:justify-start">
        {STEPS.map((s, i) => {
          const n = i + 1;
          const active = step === n;
          const done = step > n;
          return (
            <div key={s} className="flex items-center">
              <div className="flex items-center gap-2.5">
                <span
                  className={`flex h-9 w-9 items-center justify-center rounded-full text-sm font-semibold transition-colors ${
                    active
                      ? "bg-primary text-white shadow-soft"
                      : done
                      ? "bg-primaryLight text-primary"
                      : "border border-border bg-white text-stoneLight"
                  }`}
                >
                  {done ? <HiCheck size={18} /> : n}
                </span>
                <span
                  className={`text-sm ${
                    active ? "font-semibold text-ink" : done ? "font-medium text-primary" : "text-stone"
                  }`}
                >
                  {s}
                </span>
              </div>
              {i < STEPS.length - 1 && (
                <span className={`mx-3 h-px w-8 md:mx-4 md:w-16 ${step > n ? "bg-primary" : "bg-border"}`} />
              )}
            </div>
          );
        })}
      </div>

      <div className="grid gap-8 lg:grid-cols-3 lg:gap-10">
        <div className="lg:col-span-2">
          {error && (
            <p className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-danger">
              {error}
            </p>
          )}

          {/* Step 1 — Shipping */}
          {step === 1 && (
            <div className="space-y-6">
              <div className={card}>
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="font-display text-lg font-semibold text-ink">Shipping Address</h2>
                  {addresses.length > 0 && addresses.length < 5 && selectedAddressId !== null && (
                    <button type="button" onClick={pickNew} className="text-xs font-semibold text-primary hover:underline">
                      + Add New Address
                    </button>
                  )}
                </div>

                {addresses.length > 0 && (
                  <div className="mb-4 space-y-3">
                    {addresses.map((a) => (
                      <button key={a.id} type="button" onClick={() => pickAddress(a)} className={optionClass(selectedAddressId === a.id)}>
                        <Radio on={selectedAddressId === a.id} />
                        <span className="flex-1">
                          <span className="block text-sm font-semibold text-ink">
                            {a.name}
                            {a.isDefault && (
                              <span className="ml-2 rounded-full bg-primaryLight px-2 py-0.5 text-[10px] font-semibold text-primary">Default</span>
                            )}
                          </span>
                          <span className="block text-xs text-stone">{a.phone}</span>
                          <span className="block text-xs text-stone">{a.street}, {a.city}</span>
                        </span>
                      </button>
                    ))}
                    {addresses.length < 5 && (
                      <button type="button" onClick={pickNew} className={optionClass(selectedAddressId === null)}>
                        <Radio on={selectedAddressId === null} />
                        <span className="text-sm font-semibold text-ink">Use a different address</span>
                      </button>
                    )}
                  </div>
                )}

                {selectedAddressId === null && (
                  <div className="space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className={label} htmlFor="ck-name">Full name</label>
                        <input id="ck-name" required maxLength={LIMITS.name.max} value={form.name} onChange={(e) => update("name", e.target.value)} placeholder="Full name" className="yuna-input" />
                      </div>
                      <div>
                        <label className={label} htmlFor="ck-phone">Phone</label>
                        <input id="ck-phone" required maxLength={20} inputMode="tel" value={form.phone} onChange={(e) => update("phone", e.target.value)} placeholder="09xx xxx xxx" className="yuna-input" />
                      </div>
                    </div>
                    <div>
                      <label className={label} htmlFor="ck-address">Street address / Kebele</label>
                      <input id="ck-address" required maxLength={LIMITS.street.max} value={form.address} onChange={(e) => update("address", e.target.value)} placeholder="Street address / Kebele" className="yuna-input" />
                    </div>
                    <div>
                      <label className={label} htmlFor="ck-city">City</label>
                      <input id="ck-city" required maxLength={LIMITS.city.max} value={form.city} onChange={(e) => update("city", e.target.value)} placeholder="City" className="yuna-input" />
                    </div>
                    {addresses.length < 5 && (
                      <label className="flex items-center gap-2 text-sm text-ink2">
                        <input type="checkbox" checked={saveNew} onChange={(e) => setSaveNew(e.target.checked)} />
                        Save this address for my next order
                      </label>
                    )}
                  </div>
                )}

                {/* NEW: exact delivery pin (optional) */}
                <div className="mt-6 border-t border-border pt-5">
                  <h3 className="mb-1 font-display text-base font-semibold text-ink">Pin your exact location</h3>
                  <p className="mb-3 text-xs text-stone">Optional. Many places in Ethiopia have no street name, so a pin helps us find you.</p>
                  <LocationPicker value={pin} onChange={setPin} />
                </div>
              </div>

              <div className={card}>
                <h2 className="mb-4 font-display text-lg font-semibold text-ink">Shipping Method</h2>
                <div className="space-y-3">
                  {SHIPPING_METHODS.map((m) => {
                    const selected = shippingId === m.id;
                    const Icon = m.id === "express" ? HiOutlineLightningBolt : HiOutlineTruck;
                    return (
                      <button key={m.id} type="button" onClick={() => setShippingId(m.id)} className={`${optionClass(selected)} items-center`}>
                        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-primary">
                          <Icon size={20} />
                        </span>
                        <span className="flex-1">
                          <span className="block text-sm font-semibold text-ink">{m.name}</span>
                          <span className="block text-xs text-stone">{m.note}</span>
                        </span>
                        <span className="text-sm font-semibold text-ink">{currency} {m.fee}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-between">
                <Link to="/cart" className="flex items-center gap-1.5 self-center text-sm font-medium text-stone hover:text-primary">
                  <HiArrowLeft /> Back
                </Link>
                <button onClick={goToPayment} className="btn-rose">
                  Continue to Payment <HiArrowRight />
                </button>
              </div>
            </div>
          )}

          {/* Step 2 — Payment */}
          {step === 2 && (
            <div>
              <div className={card}>
                <h2 className="mb-4 font-display text-lg font-semibold text-ink">Payment Method</h2>
                <div className="space-y-3">
                  {paymentProviders.map((p) => {
                    const selected = method?.id === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setMethod(p)}
                        className={`flex w-full items-start gap-3 rounded-xl border p-4 text-left transition-all ${
                          selected
                            ? "border-primary bg-primaryLight/60 ring-2 ring-primary/15"
                            : "border-border bg-white hover:border-primary/40"
                        }`}
                      >
                        <span
                          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${
                            selected ? "border-primary" : "border-border"
                          }`}
                        >
                          {selected && <span className="h-2.5 w-2.5 rounded-full bg-primary" />}
                        </span>
                        <span className="flex-1">
                          <span className="block font-display text-base font-semibold" style={{ color: p.color }}>
                            {p.name}
                          </span>
                          <span className="mt-0.5 block text-xs leading-relaxed text-stone">{p.note}</span>
                          {p.id === "chapa" && (
                            <span className="mt-2 inline-block rounded-full bg-green-100 px-2 py-0.5 text-[10px] font-semibold text-green-700">
                              ✓ Secure payment
                            </span>
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="mt-6 flex justify-between">
                <button onClick={() => setStep(1)} className="flex items-center gap-1.5 text-sm font-medium text-stone hover:text-primary">
                  <HiArrowLeft /> Back
                </button>
                <button
                  onClick={() => method && setStep(3)}
                  disabled={!method}
                  className="btn-rose"
                >
                  Review Order <HiArrowRight />
                </button>
              </div>
            </div>
          )}

          {/* Step 3 — Review */}
          {step === 3 && (
            <div>
              <div className={`${card} mb-4`}>
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="font-display font-semibold text-ink">Deliver to</h3>
                  <button onClick={() => setStep(1)} className="text-xs font-semibold text-primary hover:underline">
                    Edit
                  </button>
                </div>
                <p className="text-sm text-ink2">{form.name} · {form.phone}</p>
                <p className="text-sm text-stone">{form.address}, {form.city}</p>
                <p className="mt-1 text-xs text-stone">{shipping.name} · {currency} {shipping.fee}</p>
              </div>

              <div className={`${card} mb-6`}>
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="font-display font-semibold text-ink">Payment</h3>
                  <button onClick={() => setStep(2)} className="text-xs font-semibold text-primary hover:underline">
                    Edit
                  </button>
                </div>
                <p className="text-sm font-medium" style={{ color: method?.color }}>{method?.name}</p>
                {method?.id === "chapa" && (
                  <p className="mt-1 text-xs text-stone">You'll be redirected to Chapa's secure payment page.</p>
                )}

                {method?.id === "cbe" && (
                  <div className="mt-4 space-y-4">
                    <div className="rounded-xl border border-primary/20 bg-primaryLight/60 p-4">
                      <p className="mb-3 text-xs text-ink2">
                        Transfer <strong>{currency} {total.toLocaleString()}</strong> to this CBE account, then fill in the details below.
                      </p>
                      <div className="space-y-2 text-sm">
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-stone">Bank</span>
                          <span className="text-right font-medium text-ink">{cbeBankDetails.bankName}</span>
                        </div>
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-stone">Account name</span>
                          <span className="text-right font-medium text-ink">{cbeBankDetails.accountName}</span>
                        </div>
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-stone">Account number</span>
                          <button
                            type="button"
                            onClick={copyAccountNumber}
                            className="rounded-full border border-border bg-white px-3 py-1 font-mono font-semibold transition-colors hover:border-primary/50"
                            title="Click to copy"
                          >
                            {cbeBankDetails.accountNumber} {copied ? "✓" : "⧉"}
                          </button>
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className={label} htmlFor="cbe-tx">CBE transaction ID</label>
                      <input
                        id="cbe-tx"
                        value={cbeTxId}
                        onChange={(e) => setCbeTxId(e.target.value)}
                        placeholder="e.g. FT24183XXXXX"
                        className="yuna-input"
                      />
                      <p className="mt-1 text-[11px] text-stoneLight">
                        Found in your CBE SMS receipt or the CBE Mobile / CBE Birr app.
                      </p>
                    </div>

                    <div>
                      <label className={label} htmlFor="cbe-proof">Screenshot of the transfer</label>
                      <input
                        id="cbe-proof"
                        type="file"
                        accept="image/*"
                        onChange={handleCbeProofChange}
                        className="w-full cursor-pointer rounded-xl border border-border bg-white px-3 py-2.5 text-xs file:mr-3 file:cursor-pointer file:rounded-full file:border-0 file:bg-primary file:px-4 file:py-1.5 file:text-xs file:font-semibold file:text-white"
                      />
                      {cbeProofPreview && (
                        <img
                          src={cbeProofPreview}
                          alt="Transfer screenshot preview"
                          className="mt-3 max-h-48 rounded-xl border border-border object-contain"
                        />
                      )}
                    </div>

                    <p className="rounded-lg bg-blush px-3 py-2 text-[11px] text-ink2">
                      Your order will show as <strong>Pending Verification</strong> until we confirm the transfer — usually within a few hours.
                    </p>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between gap-3">
                <button onClick={() => setStep(2)} className="flex items-center gap-1.5 text-sm font-medium text-stone hover:text-primary">
                  <HiArrowLeft /> Back
                </button>
                <button onClick={handleConfirm} disabled={processing} className="btn-rose">
                  {processing
                    ? "Processing…"
                    : method?.id === "chapa"
                    ? `Pay ETB ${total.toLocaleString()} via Chapa`
                    : method?.id === "cbe"
                    ? "Submit for verification"
                    : `Confirm — ${currency} ${total.toLocaleString()}`}
                  {!processing && <HiArrowRight />}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Summary */}
        <div className="h-fit rounded-2xl border border-border bg-white p-6 shadow-card lg:sticky lg:top-24">
          <h2 className="mb-4 font-display text-xl font-semibold text-ink">Order Summary</h2>
          <div className="mb-4 space-y-3 border-b border-border pb-4">
            {selectedItems.map(({ id, size, qty, product }) => {
              const img = Array.isArray(product.image) ? product.image[0] : product.image;
              return (
                <div key={`${id}-${size}`} className="flex items-center gap-3 text-sm">
                  {img ? (
                    <img
                      src={cldImage(img, { w: 100, h: 125, crop: "fill" })}
                      alt=""
                      loading="lazy"
                      className="h-14 w-12 shrink-0 rounded-lg bg-gradient-to-b from-blush to-blush2 object-cover"
                    />
                  ) : (
                    <div className="h-14 w-12 shrink-0 rounded-lg bg-gradient-to-b from-blush to-blush2" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-1 font-medium text-ink">{product.name}</p>
                    <p className="text-xs text-stone">
                      Qty {qty}
                      {variantText(size)}
                    </p>
                  </div>
                  <span className="font-medium text-ink">
                    {currency} {(product.price * qty).toLocaleString()}
                  </span>
                </div>
              );
            })}
          </div>
          <div className="space-y-2.5 text-sm">
            <div className="flex justify-between">
              <span className="text-stone">Subtotal</span>
              <span className="text-ink">{currency} {selectedTotal.toLocaleString()}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-success">
                <span>Discount ({coupon?.code})</span>
                <span>− {currency} {discount.toLocaleString()}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-stone">Delivery · {shipping.name.split(" ")[0]}</span>
              <span className="text-ink">{currency} {DELIVERY_FEE}</span>
            </div>
            <div className="flex justify-between border-t border-border pt-3 text-base font-bold text-ink">
              <span>Total</span>
              <span className="text-primary">{currency} {total.toLocaleString()}</span>
            </div>
          </div>
          <p className="mt-4 flex items-center gap-2 border-t border-border pt-4 text-[11px] text-stone">
            <HiOutlineLockClosed size={14} className="shrink-0 text-primary" />
            Your payment information is secure and encrypted.
          </p>
        </div>
      </div>
    </div>
  );
};

export default Checkout;