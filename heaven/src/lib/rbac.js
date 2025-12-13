// ═══════════════════════════════════════════════════════════════════════════════
// NOIZY.AI — Role-Based Access Control (RBAC)
// Permission system for users and resources
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Role definitions with hierarchical permissions
 */
export const ROLES = {
  // Guest - no authentication
  guest: {
    name: 'Guest',
    level: 0,
    permissions: [
      'read:public',
      'create:session',
      'read:products',
      'read:content'
    ]
  },

  // Basic user
  user: {
    name: 'User',
    level: 10,
    inherits: ['guest'],
    permissions: [
      'read:profile',
      'update:profile',
      'create:order',
      'read:orders',
      'create:conversation',
      'read:conversations',
      'create:review',
      'read:reviews',
      'use:ai',
      'subscribe'
    ]
  },

  // Artist in NOIZYVOX
  artist: {
    name: 'Artist',
    level: 20,
    inherits: ['user'],
    permissions: [
      'read:artist_profile',
      'update:artist_profile',
      'upload:voice_sample',
      'read:royalties',
      'read:earnings',
      'request:payout'
    ]
  },

  // Premium subscriber
  pro: {
    name: 'Pro',
    level: 30,
    inherits: ['user'],
    permissions: [
      'use:ai:priority',
      'use:api',
      'create:api_key',
      'read:analytics:basic'
    ]
  },

  // Staff member
  staff: {
    name: 'Staff',
    level: 50,
    inherits: ['user'],
    permissions: [
      'read:users',
      'read:orders:all',
      'update:orders',
      'read:repairs',
      'update:repairs',
      'read:analytics',
      'moderate:content',
      'respond:reviews'
    ]
  },

  // Admin
  admin: {
    name: 'Admin',
    level: 80,
    inherits: ['staff'],
    permissions: [
      'create:users',
      'update:users',
      'delete:users',
      'manage:products',
      'manage:pricing',
      'manage:content',
      'manage:coupons',
      'approve:artists',
      'process:payouts',
      'read:system',
      'update:config'
    ]
  },

  // Super admin (full access)
  superadmin: {
    name: 'Super Admin',
    level: 100,
    inherits: ['admin'],
    permissions: [
      'manage:admins',
      'manage:infrastructure',
      'delete:data',
      'access:everything'
    ]
  }
};

/**
 * Resource-based permissions with owner rules
 */
export const RESOURCE_PERMISSIONS = {
  profile: {
    owner: ['read', 'update', 'delete'],
    staff: ['read'],
    admin: ['read', 'update']
  },
  order: {
    owner: ['read'],
    staff: ['read', 'update'],
    admin: ['read', 'update', 'delete']
  },
  conversation: {
    owner: ['read', 'create', 'delete'],
    staff: ['read']
  },
  artist_profile: {
    owner: ['read', 'update'],
    staff: ['read'],
    admin: ['read', 'update', 'approve']
  },
  royalty: {
    owner: ['read'],
    admin: ['read', 'update', 'process']
  }
};

/**
 * RBAC Service
 */
export class RBACService {
  constructor(env) {
    this.env = env;
    this.permissionCache = new Map();
  }

  /**
   * Get all permissions for a role (including inherited)
   */
  getPermissionsForRole(roleName) {
    const cacheKey = `role:${roleName}`;
    if (this.permissionCache.has(cacheKey)) {
      return this.permissionCache.get(cacheKey);
    }

    const role = ROLES[roleName];
    if (!role) {
      return new Set();
    }

    const permissions = new Set(role.permissions);

    // Add inherited permissions
    if (role.inherits) {
      for (const parentRole of role.inherits) {
        const parentPerms = this.getPermissionsForRole(parentRole);
        for (const perm of parentPerms) {
          permissions.add(perm);
        }
      }
    }

    this.permissionCache.set(cacheKey, permissions);
    return permissions;
  }

  /**
   * Check if a role has a permission
   */
  hasPermission(roleName, permission) {
    // Super admin can do anything
    if (roleName === 'superadmin') {
      return true;
    }

    const permissions = this.getPermissionsForRole(roleName);

    // Direct match
    if (permissions.has(permission)) {
      return true;
    }

    // Wildcard match (e.g., "access:everything" grants all)
    if (permissions.has('access:everything')) {
      return true;
    }

    // Check category wildcard (e.g., "manage:products" includes "create:products")
    const [action, resource] = permission.split(':');
    if (permissions.has(`manage:${resource}`)) {
      return true;
    }

    return false;
  }

  /**
   * Check resource-level permission (ownership)
   */
  hasResourcePermission(user, resource, action, resourceOwnerId) {
    // Super admin bypass
    if (user.role === 'superadmin') {
      return true;
    }

    // Check if user is owner
    const isOwner = user.id === resourceOwnerId;

    // Get resource permissions
    const resourcePerms = RESOURCE_PERMISSIONS[resource];
    if (!resourcePerms) {
      // No specific rules, fall back to role permission
      return this.hasPermission(user.role, `${action}:${resource}`);
    }

    // Check owner permissions
    if (isOwner && resourcePerms.owner?.includes(action)) {
      return true;
    }

    // Check role-specific resource permissions
    if (resourcePerms[user.role]?.includes(action)) {
      return true;
    }

    // Check admin level
    if (resourcePerms.admin?.includes(action) && this.isAdmin(user.role)) {
      return true;
    }

    // Fall back to general role permission
    return this.hasPermission(user.role, `${action}:${resource}`);
  }

  /**
   * Check if role is admin level or higher
   */
  isAdmin(roleName) {
    const role = ROLES[roleName];
    return role && role.level >= ROLES.admin.level;
  }

  /**
   * Check if role is staff level or higher
   */
  isStaff(roleName) {
    const role = ROLES[roleName];
    return role && role.level >= ROLES.staff.level;
  }

  /**
   * Get role level
   */
  getRoleLevel(roleName) {
    return ROLES[roleName]?.level || 0;
  }

  /**
   * Compare roles
   */
  compareRoles(role1, role2) {
    return this.getRoleLevel(role1) - this.getRoleLevel(role2);
  }

  /**
   * Get all permissions for a user (role + custom)
   */
  async getUserPermissions(userId) {
    // Get custom permissions from KV
    const customPerms = await this.env.KV_SESSIONS.get(`user:${userId}:permissions`, 'json');
    return customPerms || [];
  }

  /**
   * Add custom permission to user
   */
  async addUserPermission(userId, permission) {
    const perms = await this.getUserPermissions(userId);
    if (!perms.includes(permission)) {
      perms.push(permission);
      await this.env.KV_SESSIONS.put(
        `user:${userId}:permissions`,
        JSON.stringify(perms)
      );
    }
  }

  /**
   * Remove custom permission from user
   */
  async removeUserPermission(userId, permission) {
    const perms = await this.getUserPermissions(userId);
    const filtered = perms.filter(p => p !== permission);
    await this.env.KV_SESSIONS.put(
      `user:${userId}:permissions`,
      JSON.stringify(filtered)
    );
  }

  /**
   * Full permission check (role + resource + custom)
   */
  async checkPermission(user, permission, resourceContext = null) {
    // Check role permission
    if (this.hasPermission(user.role, permission)) {
      return { allowed: true, reason: 'role' };
    }

    // Check resource permission if context provided
    if (resourceContext) {
      const { resource, action, ownerId } = resourceContext;
      if (this.hasResourcePermission(user, resource, action, ownerId)) {
        return { allowed: true, reason: 'resource' };
      }
    }

    // Check custom permissions
    const customPerms = await this.getUserPermissions(user.id);
    if (customPerms.includes(permission)) {
      return { allowed: true, reason: 'custom' };
    }

    return { allowed: false, reason: 'denied' };
  }
}

/**
 * Create RBAC service instance
 */
export function createRBACService(env) {
  return new RBACService(env);
}

/**
 * Permission middleware helper
 */
export function requirePermission(permission) {
  return async (request, env, ctx) => {
    const user = ctx.user;

    if (!user) {
      return new Response(JSON.stringify({ error: 'Authentication required' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const rbac = createRBACService(env);
    const result = await rbac.checkPermission(user, permission);

    if (!result.allowed) {
      return new Response(JSON.stringify({ error: 'Permission denied' }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    return null; // Continue to handler
  };
}

/**
 * Resource permission middleware helper
 */
export function requireResourcePermission(resource, action, getOwnerId) {
  return async (request, env, ctx) => {
    const user = ctx.user;

    if (!user) {
      return new Response(JSON.stringify({ error: 'Authentication required' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const ownerId = await getOwnerId(request, ctx);
    const rbac = createRBACService(env);

    if (!rbac.hasResourcePermission(user, resource, action, ownerId)) {
      return new Response(JSON.stringify({ error: 'Permission denied' }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    return null; // Continue to handler
  };
}
