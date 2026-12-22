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
    invitationUrl.value = `${window.location.origin}/?invitation=${encodeURIComponent(result.token)}`;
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
    adminInviteUrl.value = `${window.location.origin}/?invitation=${encodeURIComponent(result.token)}`;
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
      <a class="brand" href="/">
        <span class="brand-symbol"><Leaf :size="26" /></span>
        <div><strong>RACINES</strong><span>Administration centrale</span></div>
      </a>
      <div class="platform-account">
        <span class="user-avatar">{{ user.name?.slice(0, 1) || "A" }}</span>
        <div><strong>{{ user.name }}</strong><span>Super-administrateur</span></div>
        <button
          class="platform-logout"
          type="button"
          :disabled="busy"
          aria-label="Se déconnecter de l’administration centrale"
          @click="signOut"
        >
          <LogOut :size="17" /><span>Se déconnecter</span>
        </button>
      </div>
    </header>

    <main class="platform-main">
      <section class="platform-hero">
        <div>
          <span class="eyebrow">PILOTER LA PLATEFORME</span>
          <h1>Une administration centrale,<br />des familles autonomes.</h1>
          <p>
            Créez chaque espace puis confiez-le à son premier administrateur.
            Les données privées restent administrées uniquement par la famille.
          </p>
        </div>
        <div class="platform-stat">
          <Building2 :size="28" />
          <strong>{{ families.length }}</strong>
          <span>famille{{ families.length > 1 ? "s" : "" }} créée{{ families.length > 1 ? "s" : "" }}</span>
        </div>
      </section>

      <div v-if="demo" class="demo-bar platform-demo">
        <span><span class="demo-dot" />Démonstration · personnes fictives</span>
        <div>
          <button class="btn quiet" @click="switchDemoRole('demo-kambala')">
            Administrer Famille Kambala
          </button>
          <button class="btn quiet" @click="switchDemoRole('demo-lukusa')">
            Administrer Famille Lukusa
          </button>
        </div>
      </div>

      <div class="platform-grid">
        <section class="platform-card create-tenant-card">
          <div class="section-title">
            <div>
              <h2>Créer une famille</h2>
              <p>Son administrateur recevra un lien d’activation à transmettre.</p>
            </div>
            <span class="small-icon purple"><Plus :size="20" /></span>
          </div>
          <form @submit.prevent="submit">
            <label>
              Nom de la famille
              <input v-model="name" required maxlength="120" placeholder="Famille Durand" />
            </label>
            <label>
              E-mail du premier administrateur
              <input v-model="adminEmail" required type="email" placeholder="admin@famille.fr" />
            </label>
            <p v-if="error" class="form-error" role="alert">{{ error }}</p>
            <button class="btn primary" :disabled="busy">
              <LoaderCircle v-if="busy" class="spin" :size="17" />
              <Plus v-else :size="17" />Créer et inviter l’administrateur
            </button>
          </form>
          <div v-if="invitationUrl" class="platform-invitation" role="status">
            <ShieldCheck :size="20" />
            <div>
              <strong>{{ createdFamily }} est prête.</strong>
              <p>Copiez ce lien et transmettez-le au premier administrateur.</p>
              <div class="copy-field">
                <input :value="invitationUrl" readonly aria-label="Lien d’invitation" />
                <button class="icon-btn" title="Copier" @click="copyInvitation">
                  <Copy :size="17" />
                </button>
              </div>
            </div>
          </div>
        </section>

        <section class="platform-card tenant-list-card">
          <div class="section-title">
            <div>
              <h2>Familles de la plateforme</h2>
              <p>Vue d’exploitation sans accès à leurs données généalogiques.</p>
            </div>
          </div>
          <div v-if="!families.length" class="small-empty">
            Aucune famille pour le moment. Créez le premier espace ci-contre.
          </div>
          <article v-for="family in families" :key="family.id" class="tenant-row">
            <span class="tenant-icon"><Building2 :size="20" /></span>
            <div>
              <strong>{{ family.name }}</strong>
              <span>
                <Users :size="13" />{{ family.memberCount }} compte{{ family.memberCount > 1 ? "s" : "" }}
                · {{ family.adminCount }} admin
              </span>
            </div>
            <div class="tenant-actions">
              <button
                class="btn quiet"
                @click="adminInviteFamilyId = adminInviteFamilyId === family.id ? '' : family.id; adminInviteUrl = ''"
              >Inviter un admin</button>
              <a
                v-if="family.isPublic"
                class="icon-btn"
                :href="`/public/${family.publicSlug}`"
                target="_blank"
                title="Voir la page publique"
              ><ExternalLink :size="17" /></a>
              <span v-else class="tenant-private">Privée</span>
            </div>
          </article>
          <form
            v-if="adminInviteFamilyId"
            class="tenant-admin-invite"
            @submit.prevent="submitAdminInvitation"
          >
            <label
              >Adresse du nouvel administrateur<input
                v-model="adminInviteEmail"
                type="email"
                required
                placeholder="admin@famille.fr"
            /></label>
            <button class="btn primary" :disabled="busy">Créer le lien</button>
            <div v-if="adminInviteUrl" class="copy-field span-2">
              <input :value="adminInviteUrl" readonly aria-label="Lien administrateur" />
              <button class="icon-btn" type="button" title="Copier" @click="copyAdminInvitation"><Copy :size="17" /></button>
            </div>
          </form>
        </section>
      </div>
    </main>
  </div>
</template>
