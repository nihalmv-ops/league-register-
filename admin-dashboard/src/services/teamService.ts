import { request, API_BASE_URL } from './api';

export interface FranchiseTeam {
  id: string;
  name: string;
  shortCode: string;
  logoUrl: string;
  city: string;
  stadium: string;
  primaryColor: string;
  secondaryColor: string;
  totalBudget: number;
  remainingBudget: number;
  spentBudget: number;
  maxSquadSize: number;
  playersCount: number;
  coach: string;
  owner: string;
}

export interface SquadPlayerItem {
  id: string;
  registrationId: string;
  fullName: string;
  playingPosition: 'Goalkeeper' | 'Defender' | 'Midfielder' | 'Forward';
  photoUrl: string;
  age: number;
  jerseyNumber: number | null;
  isCaptain: boolean;
  soldPrice: number;
  overallRating: number;
  tier: string;
}

export interface FranchiseManagerItem {
  _id?: string;
  id?: string;
  name: string;
  email: string;
  teamId: string;
  teamName: string;
  role: 'manager';
}

export const teamService = {
  async getFranchises(): Promise<FranchiseTeam[]> {
    const res = await request<FranchiseTeam[]>('/admin/franchises');
    return res.data || [];
  },

  async createTeam(payload: Partial<FranchiseTeam>): Promise<FranchiseTeam> {
    const res = await request<FranchiseTeam>('/admin/teams', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async updateTeam(teamId: string, payload: Partial<FranchiseTeam>): Promise<FranchiseTeam> {
    const res = await request<FranchiseTeam>(`/admin/teams/${encodeURIComponent(teamId)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async uploadTeamLogo(teamId: string, file: File): Promise<{ logoUrl: string }> {
    const formData = new FormData();
    formData.append('logo', file);
    const token = localStorage.getItem('admin_token');

    const res = await fetch(`${API_BASE_URL}/admin/teams/${encodeURIComponent(teamId)}/logo`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      body: formData,
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || 'Failed to upload team logo');
    }
    return data.data;
  },

  async getTeamSquad(teamId: string): Promise<{ team: FranchiseTeam; players: SquadPlayerItem[] }> {
    const res = await request<{ team: FranchiseTeam; players: SquadPlayerItem[] }>(
      `/admin/teams/${encodeURIComponent(teamId)}/squad`
    );
    return res.data;
  },

  async getManagers(): Promise<FranchiseManagerItem[]> {
    const res = await request<FranchiseManagerItem[]>('/admin/managers');
    return res.data || [];
  },

  async createManager(payload: {
    name: string;
    email: string;
    password: string;
    teamId: string;
  }): Promise<FranchiseManagerItem> {
    const res = await request<FranchiseManagerItem>('/admin/managers', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async resetManagerPassword(managerId: string, newPassword: string): Promise<void> {
    await request(`/admin/managers/${encodeURIComponent(managerId)}/reset-password`, {
      method: 'PATCH',
      body: JSON.stringify({ newPassword }),
    });
  },
};
