// MCP Client for communicating with the MCP server
// This can be used if the MCP server is running and accessible

import { CreateTriggerInput, Trigger } from '@/types';

// Base URL for MCP server (if running as HTTP server)
// For stdio-based MCP, this would need to be handled differently
const MCP_SERVER_URL = process.env.NEXT_PUBLIC_MCP_SERVER_URL || 'http://localhost:3001';

export interface MCPResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
}

export async function createTrigger(input: CreateTriggerInput): Promise<MCPResponse<Trigger>> {
  try {
    const response = await fetch(`${MCP_SERVER_URL}/api/triggers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });

    if (!response.ok) {
      throw new Error(`Failed to create trigger: ${response.statusText}`);
    }

    const data = await response.json();
    return { success: true, data };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

export async function listTriggers(status?: 'active' | 'triggered' | 'paused' | 'all'): Promise<MCPResponse<Trigger[]>> {
  try {
    const url = new URL(`${MCP_SERVER_URL}/api/triggers`);
    if (status) {
      url.searchParams.set('status', status);
    }

    const response = await fetch(url.toString());

    if (!response.ok) {
      throw new Error(`Failed to list triggers: ${response.statusText}`);
    }

    const data = await response.json();
    return { success: true, data: data.triggers || [] };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

export async function deleteTrigger(triggerId: string): Promise<MCPResponse> {
  try {
    const response = await fetch(`${MCP_SERVER_URL}/api/triggers/${triggerId}`, {
      method: 'DELETE',
    });

    if (!response.ok) {
      throw new Error(`Failed to delete trigger: ${response.statusText}`);
    }

    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

export async function pauseTrigger(triggerId: string): Promise<MCPResponse<Trigger>> {
  try {
    const response = await fetch(`${MCP_SERVER_URL}/api/triggers/${triggerId}/pause`, {
      method: 'POST',
    });

    if (!response.ok) {
      throw new Error(`Failed to pause trigger: ${response.statusText}`);
    }

    const data = await response.json();
    return { success: true, data };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

export async function resumeTrigger(triggerId: string): Promise<MCPResponse<Trigger>> {
  try {
    const response = await fetch(`${MCP_SERVER_URL}/api/triggers/${triggerId}/resume`, {
      method: 'POST',
    });

    if (!response.ok) {
      throw new Error(`Failed to resume trigger: ${response.statusText}`);
    }

    const data = await response.json();
    return { success: true, data };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

export async function getCurrentPrice(): Promise<MCPResponse<{ price: number; timestamp: string }>> {
  try {
    const response = await fetch(`${MCP_SERVER_URL}/api/price`);

    if (!response.ok) {
      throw new Error(`Failed to get price: ${response.statusText}`);
    }

    const data = await response.json();
    return { success: true, data };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

export async function setWallet(walletAddress: string): Promise<MCPResponse> {
  try {
    const response = await fetch(`${MCP_SERVER_URL}/api/wallet`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ walletAddress }),
    });

    if (!response.ok) {
      throw new Error(`Failed to set wallet: ${response.statusText}`);
    }

    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

