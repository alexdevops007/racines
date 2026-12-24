<script setup lang="ts">
import {
  Building2,
  Copy,
  ExternalLink,
  Leaf,
  LoaderCircle,
  LogOut,
  Plus,
  ShieldCheck,
  Users,
} from "lucide-vue-next";

const props = defineProps<{
  user: Record<string, any>;
  families: Record<string, any>[];
  demo: boolean;
  createFamily: (name: string, adminEmail: string) => Promise<any>;
  inviteAdmin: (familyId: string, email: string) => Promise<any>;
  logout: () => Promise<void>;
  switchDemoRole: (id: string) => Promise<void>;
}>();
const { localePath, t } = useAppLocale();
const name = ref("");
const adminEmail = ref("");
const busy = ref(false);
const error = ref("");
const invitationUrl = ref("");
const createdFamily = ref("");
const adminInviteFamilyId = ref("");
const adminInviteEmail = ref("");
const adminInviteUrl = ref("");

async function submit() {
  if (busy.value) return;
  busy.value = true;
  error.value = "";
  invitationUrl.value = "";
  try {
    const result = await props.createFamily(name.value, adminEmail.value);
    createdFamily.value = result.family.name;
    invitationUrl.value = `${window.location.origin}${localePath("/")}?invitation=${encodeURIComponent(result.token)}`;
    name.value = "";
    adminEmail.value = "";
  } catch (reason: any) {
    error.value = reason.message;
  } finally {
    busy.value = false;
  }
}

async function copyInvitation() {
  await navigator.clipboard.writeText(invitationUrl.value);
}

async function submitAdminInvitation() {
  if (!adminInviteFamilyId.value || busy.value) return;
  busy.value = true;
  error.value = "";
  try {
    const result = await props.inviteAdmin(
      adminInviteFamilyId.value,
      adminInviteEmail.value,
    );
    adminInviteUrl.value = `${window.location.origin}${localePath("/")}?invitation=${encodeURIComponent(result.token)}`;
    adminInviteEmail.value = "";
  } catch (reason: any) {
    error.value = reason.message;
  } finally {
    busy.value = false;
  }
}
async function copyAdminInvitation() {
  await navigator.clipboard.writeText(adminInviteUrl.value);
}
async function signOut() {
  if (busy.value) return;
  busy.value = true;
  error.value = "";
  try {
    await props.logout();
  } catch (reason: any) {
    error.value = reason.message;
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <div class="platform-shell">
    <header class="platform-header">
      <a class="brand" :href="localePath('/')">
        <span class="brand-symbol"><Leaf :size="26" /></span>
        <div><strong>RACINES</strong><span>{{ t("Administration centrale") }}</span></div>
      </a>
      <div class="platform-account">
        <LocaleSwitcher />
        <span class="user-avatar">{{ user.name?.slice(0, 1) || "A" }}</span>
        <div><strong>{{ user.name }}</strong><span>{{ t("Super-administrateur") }}</span></div>
        <button
          class="platform-logout"
          type="button"
          :disabled="busy"
          :aria-label="t('Se déconnecter')"
          @click="signOut"
        >
          <LogOut :size="17" /><span>{{ t("Se déconnecter") }}</span>
        </button>
      </div>
    </header>

    <main class="platform-main">
      <section class="platform-hero">
        <div>
          <span class="eyebrow">{{ t("PILOTER LA PLATEFORME") }}</span>
          <h1>{{ t("Une administration centrale, des familles autonomes.") }}</h1>
          <p>
            {{ t("Créez chaque espace puis confiez-le à son premier administrateur. Les données privées restent administrées uniquement par la famille.") }}
          </p>
        </div>
        <div class="platform-stat">
          <Building2 :size="28" />
          <strong>{{ families.length }}</strong>
          <span>{{ t(families.length > 1 ? "familles créées" : "famille créée") }}</span>
        </div>
      </section>

      <div v-if="demo" class="demo-bar platform-demo">
        <span><span class="demo-dot" />{{ t("Démonstration · personnes fictives") }}</span>
        <div>
          <button class="btn quiet" @click="switchDemoRole('demo-kambala')">
            {{ t("Administrer") }} {{ t("Famille {name}", { name: "Kambala" }) }}
          </button>
          <button class="btn quiet" @click="switchDemoRole('demo-lukusa')">
            {{ t("Administrer") }} {{ t("Famille {name}", { name: "Lukusa" }) }}
          </button>
        </div>
      </div>

      <div class="platform-grid">
        <section class="platform-card create-tenant-card">
          <div class="section-title">
            <div>
              <h2>{{ t("Créer une famille") }}</h2>
              <p>{{ t("Son administrateur recevra un lien d’activation à transmettre.") }}</p>
            </div>
            <span class="small-icon purple"><Plus :size="20" /></span>
          </div>
          <form @submit.prevent="submit">
            <label>
              {{ t("Nom de la famille") }}
              <input
                v-model="name"
                required
                maxlength="120"
                :placeholder="t('Le nom de votre famille')"
              />
            </label>
            <label>
              {{ t("E-mail du premier administrateur") }}
              <input v-model="adminEmail" required type="email" placeholder="admin@famille.fr" />
            </label>
            <p v-if="error" class="form-error" role="alert">{{ error }}</p>
            <button class="btn primary" :disabled="busy">
              <LoaderCircle v-if="busy" class="spin" :size="17" />
              <Plus v-else :size="17" />{{ t("Créer et inviter l’administrateur") }}
            </button>
          </form>
          <div v-if="invitationUrl" class="platform-invitation" role="status">
            <ShieldCheck :size="20" />
            <div>
              <strong>{{ createdFamily }} · {{ t("Prête") }}</strong>
              <p>{{ t("Copiez ce lien et transmettez-le au premier administrateur.") }}</p>
              <div class="copy-field">
                <input :value="invitationUrl" readonly :aria-label="t('Lien d’invitation')" />
                <button class="icon-btn" :title="t('Copier')" @click="copyInvitation">
                  <Copy :size="17" />
                </button>
              </div>
            </div>
          </div>
        </section>

        <section class="platform-card tenant-list-card">
          <div class="section-title">
            <div>
              <h2>{{ t("Familles de la plateforme") }}</h2>
              <p>{{ t("Vue d’exploitation sans accès à leurs données généalogiques.") }}</p>
            </div>
          </div>
          <div v-if="!families.length" class="small-empty">
            {{ t("Aucune famille pour le moment. Créez le premier espace ci-contre.") }}
          </div>
          <article v-for="family in families" :key="family.id" class="tenant-row">
            <span class="tenant-icon"><Building2 :size="20" /></span>
            <div>
              <strong>{{ family.name }}</strong>
              <span>
                <Users :size="13" />{{ family.memberCount }} {{ t(family.memberCount > 1 ? "comptes" : "compte") }}
                · {{ family.adminCount }} {{ t(family.adminCount > 1 ? "administrateurs" : "administrateur") }}
              </span>
            </div>
            <div class="tenant-actions">
              <button
                class="btn quiet"
                @click="adminInviteFamilyId = adminInviteFamilyId === family.id ? '' : family.id; adminInviteUrl = ''"
              >{{ t("Inviter un admin") }}</button>
              <a
                v-if="family.isPublic"
                class="icon-btn"
                :href="localePath(`/public/${family.publicSlug}`)"
                target="_blank"
                :title="t('Voir la page publique')"
              ><ExternalLink :size="17" /></a>
              <span v-else class="tenant-private">{{ t("Privée") }}</span>
            </div>
          </article>
          <form
            v-if="adminInviteFamilyId"
            class="tenant-admin-invite"
            @submit.prevent="submitAdminInvitation"
          >
            <label
              >{{ t("Adresse du nouvel administrateur") }}<input
                v-model="adminInviteEmail"
                type="email"
                required
                placeholder="admin@famille.fr"
            /></label>
            <button class="btn primary" :disabled="busy">{{ t("Créer le lien") }}</button>
            <div v-if="adminInviteUrl" class="copy-field span-2">
              <input :value="adminInviteUrl" readonly :aria-label="t('Lien d’invitation')" />
              <button class="icon-btn" type="button" :title="t('Copier')" @click="copyAdminInvitation"><Copy :size="17" /></button>
            </div>
          </form>
        </section>
      </div>
    </main>
  </div>
</template>
