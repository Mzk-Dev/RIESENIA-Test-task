import { html, render, nothing } from "lit-html";
import { loadData } from "../dataLoader.js";
import { validateEmail } from "../api/emailApi.js";

import mainBannerImg from "../assets/images/main-banner.png";
import tajnaPonukaImg from "../assets/images/tanjna-ponuka.png";

import item1Img from "../assets/images/item1.png";
import item2Img from "../assets/images/item2.png";

import category1Img from "../assets/images/category1.png";
import category2Img from "../assets/images/category2.png";
import category3Img from "../assets/images/category3.png";
import category4Img from "../assets/images/category4.png";
import category5Img from "../assets/images/category5.png";

/* ═══════════════════════════════════════════════════════
   CONSTANTS & STATE
═══════════════════════════════════════════════════════ */

const LOCAL_IMAGES = {
    banner: mainBannerImg,
    ctaBanner: tajnaPonukaImg,
    products: {
        "1": item1Img,
        "2": item2Img,
    },
    categories: {
        0: category1Img,
        1: category2Img,
        2: category3Img,
        3: category4Img,
        4: category5Img,
    },
};
const MAX_QTY = 10;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^\+?[\d\s\-().]{7,20}$/;

const cartState = { items: {}, total: 0 };

/* ═══════════════════════════════════════════════════════
   UTILITY HELPERS
═══════════════════════════════════════════════════════ */
const esc = (v) =>
    String(v ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");

const fmt = (n, currency = "€") =>
    typeof n === "number" && !isNaN(n)
        ? n.toFixed(2).replace(".", ",") + `\u00a0${currency}`
        : "—";

const renderStars = (rating) => {
    const r = Math.max(0, Math.min(5, Number(rating) || 0));
    const full = Math.floor(r);
    const half = r % 1 >= 0.5 ? 1 : 0;
    const empty = 5 - full - half;
    return "★".repeat(full) + (half ? "½" : "") + "☆".repeat(empty);
};

const getBadgeText = (badge) => {
    if (!badge || typeof badge !== "object") return "";
    return badge.text ?? badge.label ?? badge.name ?? badge.value ?? "";
};

const getBadgeVariant = (badge) => {
    if (!badge || typeof badge !== "object") return "default";

    const raw = String(
        badge.variant ??
            badge.type ??
            badge.kind ??
            badge.style ??
            ""
    ).toLowerCase();

    if (
        raw.includes("discount") ||
        raw.includes("sale") ||
        raw.includes("zlava") ||
        raw.includes("zlava")
    ) {
        return "discount";
    }

    if (
        raw.includes("tag") ||
        raw.includes("new") ||
        raw.includes("info") ||
        raw.includes("label")
    ) {
        return "tag";
    }

    return "default";
};

// Images 

const getBannerImage = (banner) => {
    return LOCAL_IMAGES.banner || banner?.imageUrl || "";
};

const getCtaBannerImage = (ctaBanner) => {
    return LOCAL_IMAGES.ctaBanner || ctaBanner?.imageUrl || "";
};

const getProductImage = (product) => {
    return LOCAL_IMAGES.products?.[String(product?.id ?? "")] || product?.imageUrl || "";
};

const getCategoryImage = (category, index) => {
    return LOCAL_IMAGES.categories?.[index] || category?.imageUrl || "";
};

/* ═══════════════════════════════════════════════════════
   NOTIFICATION SYSTEM
═══════════════════════════════════════════════════════ */
let _notifRoot = null;

const getNotifRoot = () => {
    if (_notifRoot) return _notifRoot;

    _notifRoot = document.createElement("div");
    _notifRoot.className = "c-notifications";
    _notifRoot.setAttribute("role", "region");
    _notifRoot.setAttribute("aria-live", "assertive");
    _notifRoot.setAttribute("aria-label", "Notifikácie");
    document.body.appendChild(_notifRoot);

    return _notifRoot;
};

const showNotif = ({ type = "success", title = "", text = "" }) => {
    const root = getNotifRoot();

    const ICONS = {
        success: html`
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                <circle cx="10" cy="10" r="9" stroke="currentColor" stroke-width="1.5" />
                <polyline points="6,10 9,13 14,7" stroke="currentColor" stroke-width="1.67" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
        `,
        warning: html`
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                <path d="M10 2L18 17H2L10 2Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" />
                <line x1="10" y1="8" x2="10" y2="12" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
                <circle cx="10" cy="14.5" r=".8" fill="currentColor" />
            </svg>
        `,
        error: html`
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                <circle cx="10" cy="10" r="9" stroke="currentColor" stroke-width="1.5" />
                <line x1="7" y1="7" x2="13" y2="13" stroke="currentColor" stroke-width="1.67" stroke-linecap="round" />
                <line x1="13" y1="7" x2="7" y2="13" stroke="currentColor" stroke-width="1.67" stroke-linecap="round" />
            </svg>
        `,
    };

    const slot = document.createElement("div");
    root.appendChild(slot);

    const dismiss = () => {
        slot.querySelector(".c-notif")?.classList.add("c-notif--out");
        setTimeout(() => slot.remove(), 320);
    };

    render(
        html`
            <div class="c-notif c-notif--${type}" role="alert">
                <span class="c-notif__icon">${ICONS[type] ?? ICONS.success}</span>
                <div class="c-notif__body">
                    ${title ? html`<p class="c-notif__title">${title}</p>` : nothing}
                    ${text ? html`<p class="c-notif__text">${text}</p>` : nothing}
                </div>
                <button class="c-notif__close" aria-label="Zavrieť" @click=${dismiss}>×</button>
            </div>
        `,
        slot
    );

    setTimeout(dismiss, 4500);
};

/* ═══════════════════════════════════════════════════════
   CART LOGIC
═══════════════════════════════════════════════════════ */
const addToCart = (product, qty) => {
    const { id, name } = product;
    const cur = cartState.items[id] || 0;
    const next = cur + qty;

    if (next > MAX_QTY) {
        const rem = MAX_QTY - cur;

        if (rem === 0) {
            showNotif({
                type: "warning",
                title: "Limit košíka",
                text: `Produkt "${name}" má maximum ${MAX_QTY} ks.`,
            });
        } else {
            showNotif({
                type: "warning",
                title: "Prekročené množstvo",
                text: `Môžete pridať ešte ${rem}\u00a0ks produktu "${name}".`,
            });
        }

        return;
    }

    cartState.items[id] = next;
    cartState.total += qty;

    document.querySelectorAll(".js-cart-count").forEach((el) => {
        el.textContent = cartState.total;
        el.classList.toggle("is-hidden", cartState.total === 0);
        el.classList.remove("is-bumped");
        void el.offsetWidth;
        el.classList.add("is-bumped");
        setTimeout(() => el.classList.remove("is-bumped"), 350);
    });

    showNotif({
        type: "success",
        title: "Pridané do košíka",
        text: `${qty}\u00a0× ${name}`,
    });
};

/* ═══════════════════════════════════════════════════════
   MODAL — secret offer form
═══════════════════════════════════════════════════════ */
let _modalRoot = null;
let _modalPrevFocus = null;

const getModalRoot = () => {
    if (_modalRoot) return _modalRoot;
    _modalRoot = document.createElement("div");
    document.body.appendChild(_modalRoot);
    return _modalRoot;
};

const setErr = (name, msg) => {
    const inp = document.getElementById(`f-${name}`);
    const err = document.getElementById(`e-${name}`);
    inp?.classList.add("is-invalid");
    inp?.classList.remove("is-valid");
    inp?.setAttribute("aria-invalid", "true");
    if (err) err.textContent = msg;
    return false;
};

const setOk = (name) => {
    const inp = document.getElementById(`f-${name}`);
    const err = document.getElementById(`e-${name}`);
    inp?.classList.remove("is-invalid");
    inp?.classList.add("is-valid");
    inp?.setAttribute("aria-invalid", "false");
    if (err) err.textContent = "";
    return true;
};

const clearAll = () => {
    ["email", "fullName", "phone", "source"].forEach((n) => {
        const inp = document.getElementById(`f-${n}`);
        inp?.classList.remove("is-invalid", "is-valid");
        inp?.removeAttribute("aria-invalid");
        const err = document.getElementById(`e-${n}`);
        if (err) err.textContent = "";
    });
};

const validateField = (name) => {
    const inp = document.getElementById(`f-${name}`);
    if (!inp) return true;

    const val = inp.value.trim();

    if (!val) return setErr(name, "Toto pole je povinné.");
    if (name === "email" && !EMAIL_RE.test(val)) return setErr(name, "Zadajte platný e-mail.");
    if (name === "phone" && !PHONE_RE.test(val)) return setErr(name, "Zadajte platné tel. číslo.");

    return setOk(name);
};

const renderModal = (state = "form") => {
    const root = getModalRoot();

    const closeModal = () => {
        root.querySelector(".c-modal-overlay")?.classList.add("is-closing");

        setTimeout(() => {
            render(nothing, root);
            document.body.style.overflow = "";
            document.removeEventListener("keydown", trapKey);
            if (_modalPrevFocus) _modalPrevFocus.focus();
        }, 200);
    };

    const trapKey = (e) => {
        if (e.key === "Escape") {
            closeModal();
            return;
        }

        if (e.key !== "Tab") return;

        const els = [...root.querySelectorAll(
            'button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])'
        )].filter((el) => !el.closest("[hidden]") && el.offsetParent !== null);

        if (!els.length) return;

        const fi = els[0];
        const la = els[els.length - 1];

        if (e.shiftKey && document.activeElement === fi) {
            e.preventDefault();
            la.focus();
        } else if (!e.shiftKey && document.activeElement === la) {
            e.preventDefault();
            fi.focus();
        }
    };

    const handleSubmit = async (e) => {
    e.preventDefault();

    let ok = true;

    ["email", "fullName", "phone", "source"].forEach((n) => {
        if (!validateField(n)) ok = false;
    });

    if (!ok) {
        root.querySelector(".is-invalid")?.focus();
        return;
    }

    const submitBtn = document.getElementById("modal-submit");
    const submitLbl = document.getElementById("modal-submit-lbl");
    const submitSpin = document.getElementById("modal-submit-spin");
    const emailSpinner = document.getElementById("email-spinner");
    const emailVal = document.getElementById("f-email")?.value.trim() ?? "";

    const resetSubmitState = () => {
        if (submitBtn) submitBtn.disabled = false;
        if (submitLbl) submitLbl.style.opacity = "1";
        if (submitSpin) submitSpin.hidden = true;
        if (emailSpinner) emailSpinner.hidden = true;
    };

    if (submitBtn) submitBtn.disabled = true;
    if (submitLbl) submitLbl.style.opacity = "0";
    if (submitSpin) submitSpin.hidden = false;

    if (EMAIL_RE.test(emailVal)) {
        if (emailSpinner) emailSpinner.hidden = false;

        try {
            const res = await validateEmail(emailVal);

            if (emailSpinner) emailSpinner.hidden = true;

            if (!res.success) {
                setErr("email", res.message || "E-mail nie je akceptovaný.");
                resetSubmitState();
                document.getElementById("f-email")?.focus();
                return;
            }

            setOk("email");
        } catch {
            setErr("email", "Nepodarilo sa overiť e-mail. Skúste to znova.");
            resetSubmitState();
            document.getElementById("f-email")?.focus();
            return;
        }
    }

    try {
        await new Promise((r) => setTimeout(r, 450));
        renderModal("success");
    } catch {
        resetSubmitState();
    }
};

    const formTpl = html`
        <div class="c-modal__body">
            <div class="c-modal__top">
                <div class="c-modal__heading">
                    <h2 class="c-modal__title" id="modal-title">
                        Tajná ponuka produktov<br />
                        Dewalt len pre vás
                    </h2>
                </div>

                <p class="c-modal__required-note">
                    <span aria-hidden="true">*</span> povinné polia
                </p>
            </div>

            <form class="c-modal__form" id="modal-form" novalidate @submit=${handleSubmit}>
                <div class="c-modal__row c-modal__row--full">
                    <div class="c-field">
                        <label class="c-field__label" for="f-email">
                            E-mail <span aria-hidden="true" class="c-field__req">*</span>
                        </label>

                        <div class="c-field__input-wrap">
                            <input
                                class="c-field__input"
                                type="email"
                                id="f-email"
                                name="email"
                                required
                                aria-required="true"
                                aria-describedby="e-email"
                                autocomplete="email"
                                @blur=${() => validateField("email")}
                                @input=${(e) => e.target.classList.contains("is-invalid") && validateField("email")}
                            />
                            <span class="c-field__spinner" id="email-spinner" hidden aria-hidden="true"></span>
                        </div>

                        <span class="c-field__error" id="e-email" role="alert" aria-live="polite"></span>
                    </div>
                </div>

                <div class="c-modal__row c-modal__row--two">
                    <div class="c-field">
                        <label class="c-field__label" for="f-fullName">
                            Meno a priezvisko <span aria-hidden="true" class="c-field__req">*</span>
                        </label>
                        <input
                            class="c-field__input"
                            type="text"
                            id="f-fullName"
                            name="fullName"
                            required
                            aria-required="true"
                            aria-describedby="e-fullName"
                            autocomplete="name"
                            @blur=${() => validateField("fullName")}
                            @input=${(e) => e.target.classList.contains("is-invalid") && validateField("fullName")}
                        />
                        <span class="c-field__error" id="e-fullName" role="alert" aria-live="polite"></span>
                    </div>

                    <div class="c-field">
                        <label class="c-field__label" for="f-phone">
                            Telefónne číslo (mobil) <span aria-hidden="true" class="c-field__req">*</span>
                        </label>
                        <input
                            class="c-field__input"
                            type="tel"
                            id="f-phone"
                            name="phone"
                            required
                            aria-required="true"
                            aria-describedby="e-phone"
                            autocomplete="tel"
                            placeholder="+421 _ _ _  _ _ _  _ _ _"
                            @blur=${() => validateField("phone")}
                            @input=${(e) => e.target.classList.contains("is-invalid") && validateField("phone")}
                        />
                        <span class="c-field__error" id="e-phone" role="alert" aria-live="polite"></span>
                    </div>
                </div>

                <div class="c-modal__row c-modal__row--full">
                    <div class="c-field">
                        <label class="c-field__label" for="f-source">
                            Odkiaľ ste sa o tejto ponuke dozvedeli?
                            <span aria-hidden="true" class="c-field__req">*</span>
                        </label>

                        <div class="c-field__select-wrap">
                            <select
                                class="c-field__input c-field__select"
                                id="f-source"
                                name="source"
                                required
                                aria-required="true"
                                aria-describedby="e-source"
                                @change=${() => validateField("source")}
                            >
                                <option value="">Vyberte možnosť</option>
                                <option value="web">Priamo z vášho webu</option>
                                <option value="google">Google</option>
                                <option value="social">Sociálne siete</option>
                                <option value="recommendation">Odporúčanie</option>
                                <option value="other">Iné</option>
                            </select>

                            <span class="c-field__select-icon" aria-hidden="true">
                                <svg width="18" height="18" viewBox="0 0 20 20" fill="none">
                                    <path
                                        d="M5 7.5L10 12.5L15 7.5"
                                        stroke="currentColor"
                                        stroke-width="1.67"
                                        stroke-linecap="round"
                                        stroke-linejoin="round"
                                    />
                                </svg>
                            </span>
                        </div>

                        <span class="c-field__error" id="e-source" role="alert" aria-live="polite"></span>
                    </div>
                </div>

                <div class="c-modal__footer">
                    <button type="submit" class="c-btn c-btn--primary c-btn--modal-submit" id="modal-submit">
                        <span id="modal-submit-lbl">Získať tajnú ponuku</span>
                        <span class="c-btn__spinner" id="modal-submit-spin" hidden aria-hidden="true"></span>
                    </button>

                    <p class="c-modal__consent-text">
                        Odoslaním formuláru súhlasíte<br />
                        so <a href="#" class="c-modal__consent-link">spracovaním osobných údajov</a>
                    </p>
                </div>
            </form>
        </div>
    `;

    const successTpl = html`
        <div class="c-modal__success">
            <div class="c-modal__success-icon" aria-hidden="true">
                <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
                    <circle cx="24" cy="24" r="23" stroke="#E8174B" stroke-width="2" />
                    <polyline
                        points="13,24 21,32 35,16"
                        stroke="#E8174B"
                        stroke-width="2.5"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                    />
                </svg>
            </div>

            <h3 class="c-modal__success-title" tabindex="-1">Hotovo!</h3>
            <p class="c-modal__success-text">
                Vaša tajná ponuka je na ceste. Skontrolujte svoju e-mailovú schránku!
            </p>
            <button class="c-btn c-btn--primary" @click=${closeModal}>Zavrieť</button>
        </div>
    `;

    render(
        html`
            <div class="c-modal-overlay" @click=${(e) => e.target === e.currentTarget && closeModal()}>
                <div class="c-modal c-modal--offer" role="dialog" aria-modal="true" aria-labelledby="modal-title">
                    <button class="c-modal__close" aria-label="Zavrieť" @click=${closeModal}>
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                            <path
                                d="M18 6L6 18M6 6l12 12"
                                stroke="currentColor"
                                stroke-width="1.67"
                                stroke-linecap="round"
                            />
                        </svg>
                    </button>

                    ${state === "success" ? successTpl : formTpl}
                </div>
            </div>
        `,
        root
    );

    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", trapKey);

    setTimeout(() => {
        if (state === "success") {
            root.querySelector(".c-modal__success-title")?.focus();
        } else {
            root.querySelector("#f-email")?.focus();
            clearAll();
        }
    }, 60);
};

const openModal = () => {
    _modalPrevFocus = document.activeElement;
    renderModal("form");
};
/* ═══════════════════════════════════════════════════════
   PRODUCT CARD template
═══════════════════════════════════════════════════════ */
const productCard = (product) => {
    const {
        id,
        name = "Produkt",
        sku = "",
        salePrice,
        originalPrice,
        priceWithoutVAT,
        rating = 0,
        reviewCount = 0,
        badges = [],
        stock = "",
        // imageUrl = "",
        currency = "€",
    } = product;

    const productImage = getProductImage(product);

    const safePrice = typeof salePrice === "number" && !isNaN(salePrice) ? salePrice : null;
    const safeOld = typeof originalPrice === "number" && !isNaN(originalPrice) ? originalPrice : null;
    const safePriceWithoutVAT =
    typeof priceWithoutVAT === "number" && !isNaN(priceWithoutVAT) ? priceWithoutVAT : null;
    const safeRating = Math.max(0, Math.min(5, Number(rating) || 0));
    const safeReview = Math.max(0, Number(reviewCount) || 0);
    const safeBadges = Array.isArray(badges) ? badges : [];

    const getQty = (card) => parseInt(card.querySelector(".js-qty-val")?.value ?? "1", 10) || 1;

    const decQty = (e) => {
        const card = e.target.closest(".c-product-card");
        const inp = card?.querySelector(".js-qty-val");
        if (!inp) return;

        const cur = parseInt(inp.value, 10) || 1;
        if (cur > 1) inp.value = cur - 1;
    };

    const incQty = (e) => {
        const card = e.target.closest(".c-product-card");
        const inp = card?.querySelector(".js-qty-val");
        if (!inp) return;

        const cur = parseInt(inp.value, 10) || 1;

        if (cur < MAX_QTY) {
            inp.value = cur + 1;
        } else {
            showNotif({
                type: "warning",
                title: "Maximálne množstvo",
                text: `Môžete vybrať najviac ${MAX_QTY}\u00a0ks naraz.`,
            });
        }
    };

    const handleAdd = (e) => {
        const card = e.target.closest(".c-product-card");
        const qty = getQty(card);
        addToCart({ id, name }, qty);
    };

    const toggleWish = (e) => {
        const btn = e.currentTarget;
        const pressed = btn.getAttribute("aria-pressed") === "true";
        btn.setAttribute("aria-pressed", String(!pressed));
        btn.classList.toggle("is-active", !pressed);
    };

    const imgTpl = productImage
        ? html`<img class="c-product-card__img" src=${productImage} alt=${name} loading="lazy" />`
        : html`
              <div class="c-product-card__img-ph" role="img" aria-label=${`${name} – náhradný obrázok`}>
                  <svg width="72" height="72" viewBox="0 0 72 72" fill="none" aria-hidden="true">
                      <rect width="72" height="72" rx="8" fill="#F0F0F0" />
                      <circle cx="36" cy="28" r="12" fill="#DDD" />
                      <path d="M12 58 Q36 34 60 58" stroke="#DDD" stroke-width="3" fill="none" />
                  </svg>
              </div>
          `;

    return html`
        <article class="c-product-card" data-id=${id}>
            <div class="c-product-card__media">
                <div class="c-product-card__badges">
                    ${safeBadges.map((badge) => {
                        const text = getBadgeText(badge);
                        if (!text) return nothing;

                        const variant = getBadgeVariant(badge);

                        return html`
                            <span class="c-product-card__badge c-product-card__badge--${variant}">
                                ${text}
                            </span>
                        `;
                    })}
                </div>

                <div class="c-product-card__actions-top">
                    <button class="c-product-card__action-btn" aria-label=${`Porovnať ${name}`}>
                     <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M8.51855 0.0501709V1.95837C8.80054 2.06622 9.0395 2.25971 9.20605 2.50623L13.3672 1.64099L13.4062 1.63318L13.4229 1.66931L15.3008 5.70642H16.0498V6.4281C16.0498 8.04962 14.7309 9.36853 13.1094 9.36853C11.4879 9.36853 10.1689 8.04962 10.1689 6.4281V5.70642H10.918L12.2021 2.94275L9.44141 3.51697C9.3684 4.0502 9.00635 4.49031 8.51855 4.67712V12.5814H9.60547C10.3846 12.5814 11.0186 13.2154 11.0186 13.9945V14.4877H12.0498V15.5248H3.98145V14.4877H5.0127V13.9945C5.0127 13.2154 5.64664 12.5814 6.42578 12.5814H7.48145V4.6781C7.17867 4.56221 6.9248 4.34868 6.75781 4.07556L3.63672 4.724L5.08203 7.83142H5.83105V8.5531C5.83105 10.1746 4.51215 11.4935 2.89062 11.4935C1.2691 11.4935 -0.0498047 10.1746 -0.0498047 8.5531V7.83142H0.699219L2.51953 3.91833L2.53027 3.8949L2.55469 3.89001L6.56934 3.05408C6.66225 2.55062 7.01389 2.13828 7.48145 1.95935V0.0501709H8.51855ZM6.42578 13.6185C6.2188 13.6185 6.0498 13.7875 6.0498 13.9945V14.4877H9.98145V13.9945C9.98145 13.7875 9.81248 13.6185 9.60547 13.6185H6.42578ZM1.01562 8.86853C1.16642 9.7682 1.94884 10.4564 2.89062 10.4564C3.83241 10.4564 4.61483 9.7682 4.76562 8.86853H1.01562ZM11.2344 6.74353C11.3852 7.6432 12.1676 8.33142 13.1094 8.33142C14.0512 8.33142 14.8336 7.6432 14.9844 6.74353H11.2344ZM1.84473 7.83142H3.93652L2.89062 5.57947L1.84473 7.83142ZM12.0635 5.70642H14.1553L13.1094 3.45447L12.0635 5.70642ZM8 2.89978C7.76915 2.89978 7.58105 3.08787 7.58105 3.31873C7.58105 3.54958 7.76915 3.73767 8 3.73767C8.23085 3.73767 8.41895 3.54958 8.41895 3.31873C8.41895 3.08787 8.23085 2.89978 8 2.89978Z" fill="#070216" stroke="#070216" stroke-width="0.1"/>
                    </svg>

                    </button>

                    <button
                        class="c-product-card__action-btn c-product-card__wish"
                        aria-label=${`Uložiť ${name}`}
                        aria-pressed="false"
                        @click=${toggleWish}
                    >
                        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                            <path
                                d="M17.37 3.84a4.85 4.85 0 0 0-6.87 0L10 4.34l-.5-.5a4.85 4.85 0 0 0-6.87 6.87L10 18.18l7.37-7.37a4.85 4.85 0 0 0 0-6.87z"
                                stroke="currentColor"
                                stroke-width="1.5"
                                stroke-linecap="round"
                                stroke-linejoin="round"
                            />
                        </svg>
                    </button>
                </div>

                ${imgTpl}
            </div>

            <div class="c-product-card__body">
                <div class="c-product-card__rating" aria-label=${`Hodnotenie: ${safeRating} z 5, ${safeReview} recenzií`}>
                    <span class="c-product-card__stars" aria-hidden="true">${renderStars(safeRating)}</span>
                    <span class="c-product-card__reviews">(${safeReview})</span>
                </div>

                <h3 class="c-product-card__name">${name}</h3>

                ${sku ? html`<p class="c-product-card__code">${sku}</p>` : nothing}

               <div class="c-product-card__pricing">
                    ${safeOld ? html`<s class="c-product-card__price-old">${fmt(safeOld, currency)}</s>` : nothing}

                    <span class=${"c-product-card__price" + (safeOld ? " c-product-card__price--sale" : "")}>
                        ${safePrice !== null ? fmt(safePrice, currency) : "—"}
                    </span>

                    ${safePriceWithoutVAT !== null
                        ? html`<span class="c-product-card__price-vat">${fmt(safePriceWithoutVAT, currency)} bez DPH</span>`
                        : nothing}
                </div>

                ${stock
                    ? html`<span class="c-product-card__stock">${stock}</span>`
                    : nothing}
            </div>

            <div class="c-product-card__footer">
                <div class="c-product-card__qty" role="group" aria-label="Počet kusov">
                    <button class="c-product-card__qty-btn" aria-label="Znížiť" @click=${decQty}>−</button>

                    <input
                        class="c-product-card__qty-val js-qty-val"
                        type="number"
                        min="1"
                        max=${MAX_QTY}
                        value="1"
                        aria-label="Množstvo"
                        readonly
                    />

                    <button class="c-product-card__qty-btn" aria-label="Zvýšiť" @click=${incQty}>+</button>
                </div>

                <button class="c-btn c-btn--primary c-btn--cart" aria-label=${`Pridať ${name} do košíka`} @click=${handleAdd}>
                    <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                        <path
                            d="M2.5 2.5h1.67l1.23 6.83a1.67 1.67 0 0 0 1.65 1.42h7.12a1.67 1.67 0 0 0 1.65-1.42l.83-4.33H4.58M8.75 15.42a.83.83 0 1 1-1.67 0 .83.83 0 0 1 1.67 0zm6.67 0a.83.83 0 1 1-1.67 0 .83.83 0 0 1 1.67 0z"
                            stroke="currentColor"
                            stroke-width="1.67"
                            stroke-linecap="round"
                            stroke-linejoin="round"
                        />
                    </svg>
                    Do košíka
                </button>
            </div>
        </article>
    `;
};

/* ═══════════════════════════════════════════════════════
   CATEGORY CARD template
═══════════════════════════════════════════════════════ */
const categoryCard = (cat, index) => {
    const {
        name = "",
        productCount,
        count,
        subcategories = [],
        link = "#",
        ctaText = "Všetky kategórie",
    } = cat;

    const rawCount = productCount ?? count;
    const safeCount =
        typeof rawCount === "number" && !isNaN(rawCount) ? rawCount : null;

    const safeSubs = Array.isArray(subcategories) ? subcategories : [];

    // Wide cards after layout reorder:
    // card 2 => index 1
    // card 4 => index 3
    const isWideCard = index === 1 || index === 3;

    const splitIndex = Math.ceil(safeSubs.length / 2);
    const col1 = isWideCard ? safeSubs.slice(0, splitIndex) : safeSubs;
    const col2 = isWideCard ? safeSubs.slice(splitIndex) : [];

    const categoryImage = getCategoryImage(cat, index);
    const imgStyle = categoryImage ? `background-image:url('${esc(categoryImage)}')` : "";

    return html`
        <div
            class="c-category-card"
            role="listitem"
            tabindex="0"
            aria-label=${name + (safeCount !== null ? `, ${safeCount} produktov` : "")}
            @keydown=${(e) => {
                if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    e.currentTarget.click();
                }
            }}
        >
            <div class="c-category-card__img" style=${imgStyle} aria-hidden="true"></div>
            <div class="c-category-card__overlay" aria-hidden="true"></div>

            <div class="c-category-card__top">
                <span class="c-category-card__name">${name}</span>

                ${safeCount !== null
                    ? html`
                          <span
                              class="c-category-card__count"
                              aria-label=${`${safeCount} produktov`}
                          >
                              ${safeCount}
                          </span>
                      `
                    : nothing}
            </div>

            <div class="c-category-card__body">
                <div class="c-category-card__cols ${isWideCard ? "is-two-columns" : "is-one-column"}">
                    <ul class="c-category-card__sub-list" aria-label=${`Podkategórie ${name}`}>
                        ${col1.map((s) => {
                            const itemName = typeof s === "object" ? s.name || "" : s;
                            const itemLink = typeof s === "object" ? s.link || "#" : "#";

                            return html`
                                <li>
                                    <a href=${itemLink} class="c-category-card__sub-link">
                                        ${itemName}
                                    </a>
                                </li>
                            `;
                        })}
                    </ul>

                    ${col2.length
                        ? html`
                              <ul class="c-category-card__sub-list">
                                  ${col2.map((s) => {
                                      const itemName = typeof s === "object" ? s.name || "" : s;
                                      const itemLink = typeof s === "object" ? s.link || "#" : "#";

                                      return html`
                                          <li>
                                              <a href=${itemLink} class="c-category-card__sub-link">
                                                  ${itemName}
                                              </a>
                                          </li>
                                      `;
                                  })}
                              </ul>
                          `
                        : nothing}
                </div>

                <a href=${link || "#"} class="c-category-card__all">
                    ${ctaText}
                    <svg width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                        <path
                            d="M4.17 10h11.66M10 4.17L15.83 10 10 15.83"
                            stroke="currentColor"
                            stroke-width="1.67"
                            stroke-linecap="round"
                            stroke-linejoin="round"
                        />
                    </svg>
                </a>
            </div>
        </div>
    `;
};
const reorderCategoriesForLayout = (categories) => {
    if (!Array.isArray(categories)) return [];
    if (categories.length < 5) return categories;

    return [
        categories[0],
        categories[1],
        categories[4],
        categories[2],
        categories[3],
        ...categories.slice(5),
    ];
};
/* ═══════════════════════════════════════════════════════
   SECTION TEMPLATES
═══════════════════════════════════════════════════════ */
const handleCtaClick = () => openModal();

const handleBannerClick = () => {
    document.querySelector(".c-solution-content")?.scrollIntoView({
        behavior: "smooth",
        block: "start",
    });
};

const solutionBanner = (banner) => html`
    <div class="c-solution-banner">
        <div class="c-solution-banner__image" style="background-image: url(${getBannerImage(banner)});"></div>
        <div class="c-solution-banner__overlay"></div>

        <div class="c-solution-banner__content">
            <h1 class="c-solution-banner__content__title">${banner.title}</h1>
            <div class="c-solution-banner__content__description">${banner.description}</div>

            <button class="c-solution-banner__content__button" @click=${() => handleBannerClick()}>
                <span class="sb-text">${banner.ctaText}</span>
                <svg class="sb-icon" width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                    <path
                        d="M4.16663 10H15.8333M15.8333 10L9.99996 4.16669M15.8333 10L9.99996 15.8334"
                        stroke="currentColor"
                        stroke-width="1.67"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                    />
                </svg>
            </button>
        </div>
    </div>
`;

const solutionCta = (ctaBanner) => html`
    <div class="c-solution-cta">
        <div class="c-solution-cta__image" style="background-image: url(${getCtaBannerImage(ctaBanner)});"></div>
        <div class="c-solution-cta__overlay"></div>

        <div class="c-solution-cta__content">
            <h2 class="c-solution-cta__content__title">${ctaBanner.title}</h2>
            <div class="c-solution-cta__content__description">${ctaBanner.description}</div>

            <button class="c-solution-cta__content__button" @click=${() => handleCtaClick()}>
                <span class="sc-text">${ctaBanner.ctaText}</span>
                <svg class="sc-icon" width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                    <path
                        d="M4.16663 10H15.8333M15.8333 10L9.99996 4.16669M15.8333 10L9.99996 15.8334"
                        stroke="currentColor"
                        stroke-width="1.67"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                    />
                </svg>
            </button>
        </div>
    </div>
`;

/* ═══════════════════════════════════════════════════════
   MAIN PAGE TEMPLATE
═══════════════════════════════════════════════════════ */
export const renderSolutionPage = (data) => {
    if (!data) {
        return html`
            <div class="l-solution">
                <p class="l-solution__loading">Načítavam…</p>
            </div>
        `;
    }

    console.log("data.banner:\n", data.banner);
    console.log("data.ctaBanner:\n", data.ctaBanner);
    console.log("data.products:\n", data.products);
    console.log("data.categories:\n", data.categories);

    const products = Array.isArray(data.products) ? data.products : [];
    const rawCategories = Array.isArray(data.categories) ? data.categories : [];
    const categories = reorderCategoriesForLayout(rawCategories);

    return html`
        <div class="l-solution">
            <div class="l-solution__banner">
                <div class="l-container">
                    ${data.banner ? solutionBanner(data.banner) : nothing}
                </div>
            </div>

            <div class="l-solution__content">
                <div class="l-container is-shorter">
                    <div class="c-solution-content">
                        <div class="c-solution-content__cta">
                            ${data.ctaBanner ? solutionCta(data.ctaBanner) : nothing}
                        </div>

                        <div class="c-solution-content__products" role="list" aria-label="Produkty">
                            ${products.length
                                ? products.map((p) => productCard(p))
                                : html`<p class="c-solution-content__empty">Žiadne produkty nie sú k dispozícii.</p>`}
                        </div>
                    </div>
                </div>
            </div>

            <div class="l-solution__categories">
                <div class="l-container">
                    <div class="c-solution-categories">
                        <h2 class="c-solution-categories__title">Top kategórie produktov</h2>

                        ${categories.length
                            ? html`
                                  <div class="c-solution-categories__grid" role="list" aria-label="Kategórie produktov">
                                      ${categories.map((c, index) => categoryCard(c, index))}
                                  </div>
                              `
                            : html`
                                  <p class="c-solution-categories__empty">
                                      Kategórie nie sú momentálne dostupné.
                                  </p>
                              `}
                    </div>
                </div>
            </div>
        </div>
    `;
};

/* ═══════════════════════════════════════════════════════
   LOAD & RENDER
═══════════════════════════════════════════════════════ */
export const loadAndRenderSolutionPage = async () => {
    try {
        const data = await loadData();
        return renderSolutionPage(data);
    } catch (error) {
        return html`<div class="l-solution">Error loading data: ${error.message}</div>`;
    }
};