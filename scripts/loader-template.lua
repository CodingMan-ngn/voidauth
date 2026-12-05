-- voidAuth loader template
local SCRIPT_ID = "YOUR_SCRIPT_ID"
local API_BASE = "https://your-domain.com"

local _k = (getgenv or getfenv or function() return {} end)().script_key or ""
local _h = game:GetService("RbxAnalyticsService"):GetClientId()

local ok, resp = pcall(function()
  return game:HttpPost(
    API_BASE .. "/api/validate",
    game:GetService("HttpService"):JSONEncode({ script_id = SCRIPT_ID, user_key = _k, hwid = _h }),
    Enum.HttpContentType.ApplicationJson
  )
end)

if not ok then
  return game:GetService("Players").LocalPlayer:Kick("[voidAuth] Validation failed")
end

local data = game:GetService("HttpService"):JSONDecode(resp)
if not data.success then
  return game:GetService("Players").LocalPlayer:Kick("[voidAuth] " .. tostring(data.message))
end

local env = getgenv and getgenv() or getfenv()
env.LRM_UserKey      = data.data.user_key
env.LRM_DiscordID    = data.data.discord_id
env.LRM_Username     = data.data.discord_username
env.LRM_IsUserPremium = data.data.is_premium
env.LRM_ExpiryDate   = data.data.expires_at
env.LRM_HWID         = data.data.hwid

loadstring(game:HttpGet(API_BASE .. "/cdn/scripts/" .. SCRIPT_ID .. ".lua"))()
