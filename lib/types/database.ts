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

// --- Bloco 2: Banco de Atividades ---
export type ProductivityMode = 'manual' | 'auto';
export type CostMode = 'simple' | 'composed';
export type InputGroupType = 'material' | 'labor' | 'equipment' | 'other';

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

// --- Bloco 2 ---

export type Phase = {
  id: string;
  tenant_id: string;
  name: string;
  order_index: number;
  color: string | null;
  active: boolean;
  created_at: string;
  updated_at: string;
};

export type ActivityCategory = {
  id: string;
  tenant_id: string;
  name: string;
  order_index: number;
  active: boolean;
  created_at: string;
  updated_at: string;
};

export type Unit = {
  id: string;
  tenant_id: string;
  abbreviation: string;
  name: string;
  is_system: boolean;
  created_at: string;
};

export type Activity = {
  id: string;
  tenant_id: string;
  code: string;
  name: string;
  description: string | null;
  unit_id: string | null;
  category_id: string | null;
  alert_enabled: boolean;
  alert_days: number;
  productivity_mode: ProductivityMode;
  productivity_manual: number | null;
  productivity_calculated: number | null;
  productivity_sample_count: number;
  cost_mode: CostMode;
  direct_cost: number | null;
  active: boolean;
  created_at: string;
  updated_at: string;
};

export type ActivityPhase = {
  activity_id: string;
  phase_id: string;
  created_at: string;
};

export type ActivityInput = {
  id: string;
  tenant_id: string;
  activity_id: string;
  /**
   * FK para `materials(id)` (adicionada em 0011, Bloco 3 sub-bloco 3.3,
   * ON DELETE RESTRICT). NULL para insumos cadastrados manualmente sem
   * material vinculado.
   */
  material_id: string | null;
  code: string | null;
  description: string;
  group_type: InputGroupType;
  unit: string;
  coefficient: number;
  unit_cost: number;
  /** `generated always as (coefficient * unit_cost) stored` — read-only. */
  total_cost: number;
  created_at: string;
};

// --- Bloco 3: Banco de Materiais e Insumos ---

export type MaterialGroup = {
  id: string;
  tenant_id: string;
  name: string;
  /** Mapeamento para activity_inputs.group_type (migration 0012). */
  input_group_type: InputGroupType;
  order_index: number;
  active: boolean;
  created_at: string;
  updated_at: string;
};

/**
 * Material enriquecido com grupo e unidade — usado no seletor da InsumosTab.
 * Retornado por getActivityForEditAction (query com JOIN).
 */
export type MaterialForPicker = {
  id: string;
  code: string;
  description: string;
  group_id: string | null;
  group_name: string | null;
  /** Determinado pelo grupo — usado para preencher activity_inputs.group_type. */
  group_input_type: InputGroupType;
  unit_id: string | null;
  unit_abbreviation: string | null;
  unit_cost: number | null;
  active: boolean;
};

export type Material = {
  id: string;
  tenant_id: string;
  code: string;
  description: string;
  detailed_description: string | null;
  group_id: string | null;
  unit_id: string | null;
  /** NULL ou 0 disparam badge "Sem preço" no front (regra de UX). */
  unit_cost: number | null;
  active: boolean;
  /** Reservados para módulo de compras futuro — não exibidos no Bloco 3. */
  supplier_id: string | null;
  brand: string | null;
  manufacturer_code: string | null;
  created_at: string;
  updated_at: string;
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

      // --- Bloco 2 ---

      phases: {
        Row: Phase;
        Insert: Partial<Phase> & { tenant_id: string; name: string };
        Update: Partial<Phase>;
        Relationships: [
          {
            foreignKeyName: 'phases_tenant_id_fkey';
            columns: ['tenant_id'];
            referencedRelation: 'tenants';
            referencedColumns: ['id'];
          },
        ];
      };
      activity_categories: {
        Row: ActivityCategory;
        Insert: Partial<ActivityCategory> & {
          tenant_id: string;
          name: string;
        };
        Update: Partial<ActivityCategory>;
        Relationships: [
          {
            foreignKeyName: 'activity_categories_tenant_id_fkey';
            columns: ['tenant_id'];
            referencedRelation: 'tenants';
            referencedColumns: ['id'];
          },
        ];
      };
      units: {
        Row: Unit;
        Insert: Partial<Unit> & {
          tenant_id: string;
          abbreviation: string;
          name: string;
        };
        Update: Partial<Unit>;
        Relationships: [
          {
            foreignKeyName: 'units_tenant_id_fkey';
            columns: ['tenant_id'];
            referencedRelation: 'tenants';
            referencedColumns: ['id'];
          },
        ];
      };
      activities: {
        Row: Activity;
        Insert: Partial<Activity> & {
          tenant_id: string;
          code: string;
          name: string;
        };
        Update: Partial<Activity>;
        Relationships: [
          {
            foreignKeyName: 'activities_tenant_id_fkey';
            columns: ['tenant_id'];
            referencedRelation: 'tenants';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'activities_unit_id_fkey';
            columns: ['unit_id'];
            referencedRelation: 'units';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'activities_category_id_fkey';
            columns: ['category_id'];
            referencedRelation: 'activity_categories';
            referencedColumns: ['id'];
          },
        ];
      };
      activity_phases: {
        Row: ActivityPhase;
        Insert: Partial<ActivityPhase> & {
          activity_id: string;
          phase_id: string;
        };
        Update: Partial<ActivityPhase>;
        Relationships: [
          {
            foreignKeyName: 'activity_phases_activity_id_fkey';
            columns: ['activity_id'];
            referencedRelation: 'activities';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'activity_phases_phase_id_fkey';
            columns: ['phase_id'];
            referencedRelation: 'phases';
            referencedColumns: ['id'];
          },
        ];
      };
      activity_inputs: {
        Row: ActivityInput;
        // total_cost é generated — nunca aceito no Insert/Update.
        Insert: Omit<Partial<ActivityInput>, 'total_cost'> & {
          tenant_id: string;
          activity_id: string;
          description: string;
          group_type: InputGroupType;
          unit: string;
        };
        Update: Omit<Partial<ActivityInput>, 'total_cost'>;
        Relationships: [
          {
            foreignKeyName: 'activity_inputs_tenant_id_fkey';
            columns: ['tenant_id'];
            referencedRelation: 'tenants';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'activity_inputs_activity_id_fkey';
            columns: ['activity_id'];
            referencedRelation: 'activities';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'activity_inputs_material_id_fkey';
            columns: ['material_id'];
            referencedRelation: 'materials';
            referencedColumns: ['id'];
          },
        ];
      };

      // --- Bloco 3 ---

      material_groups: {
        Row: MaterialGroup;
        Insert: Partial<MaterialGroup> & { tenant_id: string; name: string };
        Update: Partial<MaterialGroup>;
        Relationships: [
          {
            foreignKeyName: 'material_groups_tenant_id_fkey';
            columns: ['tenant_id'];
            referencedRelation: 'tenants';
            referencedColumns: ['id'];
          },
        ];
      };
      materials: {
        Row: Material;
        Insert: Partial<Material> & {
          tenant_id: string;
          code: string;
          description: string;
        };
        Update: Partial<Material>;
        Relationships: [
          {
            foreignKeyName: 'materials_tenant_id_fkey';
            columns: ['tenant_id'];
            referencedRelation: 'tenants';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'materials_group_id_fkey';
            columns: ['group_id'];
            referencedRelation: 'material_groups';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'materials_unit_id_fkey';
            columns: ['unit_id'];
            referencedRelation: 'units';
            referencedColumns: ['id'];
          },
        ];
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
      productivity_mode: ProductivityMode;
      cost_mode: CostMode;
      input_group_type: InputGroupType;
    };
    CompositeTypes: Empty;
  };
};
