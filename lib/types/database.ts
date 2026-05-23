/**
 * Types do schema do Supabase (hand-written no Sub-bloco 1.1).
 *
 * Substituir por geração automática quando o projeto estiver linkado:
 *
 *   npx supabase gen types typescript --linked > lib/types/database.ts
 *
 * Até lá, mantenha em sincronia com as migrations em supabase/migrations/.
 */

export type Plan = 'free' | 'starter' | 'silver' | 'gold';
export type PlanStatus = 'active' | 'suspended' | 'cancelled';
export type MemberRole = 'admin' | 'user';
export type MemberStatus = 'active' | 'invited' | 'removed';

/** Permissões granulares (definidas pelo Admin no convite). */
export type Permissions = {
  launch_daily_records?: boolean;
  create_edit_works?: boolean;
  create_edit_teams?: boolean;
  create_edit_activities?: boolean;
  view_reports_indices?: boolean;
  export_csv?: boolean;
};

export type Tenant = {
  id: string;
  name: string;
  cnpj: string | null;
  logo_url: string | null;
  cep: string | null;
  address: string | null;
  address_number: string | null;
  address_complement: string | null;
  neighborhood: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  plan: Plan;
  plan_status: PlanStatus;
  hotmart_subscription_id: string | null;
  working_days_per_week: number;
  working_days_per_month: number;
  created_at: string;
  updated_at: string;
};

export type TenantMember = {
  id: string;
  tenant_id: string;
  user_id: string;
  role: MemberRole;
  permissions: Permissions;
  access_all_works: boolean;
  work_ids: string[];
  status: MemberStatus;
  last_activity_at: string | null;
  created_at: string;
  updated_at: string;
};

export type Invitation = {
  id: string;
  tenant_id: string;
  invited_by: string;
  email: string;
  name: string;
  role: MemberRole;
  permissions: Permissions;
  access_all_works: boolean;
  work_ids: string[];
  token: string;
  expires_at: string;
  accepted_at: string | null;
  cancelled_at: string | null;
  created_at: string;
};

export type HotmartProduct = {
  id: string;
  hotmart_product_id: string;
  plan: Plan;
  description: string | null;
  created_at: string;
};

export type PlanFeature = {
  id: string;
  plan: Plan;
  max_members: number | null;
  max_works: number | null;
  feature_key: string;
  enabled: boolean;
  created_at: string;
};

// Formato esperado pelos clients tipados de @supabase/supabase-js + @supabase/ssr.
// Estrutura compatível com `supabase gen types typescript`:
// cada table tem Row/Insert/Update/Relationships; schema tem Views/Functions/
// Enums/CompositeTypes.

type Empty = Record<string, never>;

export type Database = {
  public: {
    Tables: {
      tenants: {
        Row: Tenant;
        Insert: Partial<Tenant> & { name: string };
        Update: Partial<Tenant>;
        Relationships: [];
      };
      tenant_members: {
        Row: TenantMember;
        Insert: Partial<TenantMember> & { tenant_id: string; user_id: string };
        Update: Partial<TenantMember>;
        Relationships: [
          {
            foreignKeyName: 'tenant_members_tenant_id_fkey';
            columns: ['tenant_id'];
            referencedRelation: 'tenants';
            referencedColumns: ['id'];
          },
        ];
      };
      invitations: {
        Row: Invitation;
        Insert: Partial<Invitation> & {
          tenant_id: string;
          invited_by: string;
          email: string;
          name: string;
          token: string;
          expires_at: string;
        };
        Update: Partial<Invitation>;
        Relationships: [
          {
            foreignKeyName: 'invitations_tenant_id_fkey';
            columns: ['tenant_id'];
            referencedRelation: 'tenants';
            referencedColumns: ['id'];
          },
        ];
      };
      hotmart_products: {
        Row: HotmartProduct;
        Insert: Partial<HotmartProduct> & {
          hotmart_product_id: string;
          plan: Plan;
        };
        Update: Partial<HotmartProduct>;
        Relationships: [];
      };
      plan_features: {
        Row: PlanFeature;
        Insert: Partial<PlanFeature> & {
          plan: Plan;
          feature_key: string;
        };
        Update: Partial<PlanFeature>;
        Relationships: [];
      };
    };
    Views: Empty;
    Functions: {
      current_tenant_id: {
        Args: Empty;
        Returns: string | null;
      };
      is_tenant_admin: {
        Args: Empty;
        Returns: boolean;
      };
      seed_tenant_defaults: {
        Args: { p_tenant_id: string };
        Returns: void;
      };
    };
    Enums: {
      plan: Plan;
      plan_status: PlanStatus;
      member_role: MemberRole;
      member_status: MemberStatus;
    };
    CompositeTypes: Empty;
  };
};
