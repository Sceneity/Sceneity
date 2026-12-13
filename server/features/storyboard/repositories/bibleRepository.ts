import pool from '../../../config/db.js';

export class BibleRepository {
    // ─── Characters ───
    async listCharacters(storyboardId: any) {
        const query = `
            SELECT c.*,
                COALESCE(
                    json_agg(DISTINCT jsonb_build_object(
                        'id', o.id,
                        'name', o.name,
                        'description', o.description,
                        'style', o.style,
                        'color_palette', o.color_palette,
                        'reference_image_url', o.reference_image_url
                    )) FILTER (WHERE o.id IS NOT NULL), '[]'
                ) as outfits,
                COALESCE(
                    json_agg(DISTINCT jsonb_build_object(
                        'id', r.id,
                        'tag', r.tag,
                        'image_url', r.image_url,
                        'notes', r.notes
                    )) FILTER (WHERE r.id IS NOT NULL), '[]'
                ) as references
            FROM storyboard_characters c
            LEFT JOIN storyboard_character_outfits o ON o.character_id = c.id
            LEFT JOIN storyboard_character_references r ON r.character_id = c.id
            WHERE c.storyboard_id = $1
            GROUP BY c.id
            ORDER BY c.created_at ASC;
        `;
        const res = await pool.query(query, [storyboardId]);
        return res.rows;
    }

    async getCharacterById(characterId: any) {
        const query = `
            SELECT c.*,
                COALESCE(
                    json_agg(DISTINCT jsonb_build_object(
                        'id', o.id,
                        'name', o.name,
                        'description', o.description,
                        'style', o.style,
                        'color_palette', o.color_palette,
                        'reference_image_url', o.reference_image_url
                    )) FILTER (WHERE o.id IS NOT NULL), '[]'
                ) as outfits
            FROM storyboard_characters c
            LEFT JOIN storyboard_character_outfits o ON o.character_id = c.id
            WHERE c.id = $1
            GROUP BY c.id;
        `;
        const res = await pool.query(query, [characterId]);
        return res.rows[0] || null;
    }

    async createCharacter(params: any) {
        const id = params.id || `char_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
        const query = `
            INSERT INTO storyboard_characters (
                id, storyboard_id, user_id, name, role, age, gender, description, personality,
                physical_attributes, face_references, wardrobe, consistency_locks, voice_id, voice_timbre,
                created_at, updated_at
            ) VALUES (
                $1, $2, $3, $4, $5, $6, $7, $8, $9,
                $10, $11, $12, $13, $14, $15,
                NOW(), NOW()
            ) RETURNING *;
        `;
        const res = await pool.query(query, [
            id,
            params.storyboardId,
            params.userId || null,
            params.name,
            params.role || 'Protagonist',
            params.age || '30',
            params.gender || 'Any',
            params.description || '',
            params.personality || '',
            JSON.stringify(params.physicalAttributes || { hair: '', eyes: '', skin: '', height: '', build: '' }),
            JSON.stringify(params.faceReferences || []),
            JSON.stringify(params.wardrobe || []),
            JSON.stringify(params.consistencyLocks || { face: true, wardrobe: true, hair: true, age: true }),
            params.voiceId || null,
            params.voiceTimbre || 'neutral'
        ]);
        return res.rows[0];
    }

    async updateCharacter(characterId: any, updates: any) {
        const allowedFields = {
            name: 'name',
            role: 'role',
            age: 'age',
            gender: 'gender',
            description: 'description',
            personality: 'personality',
            physicalAttributes: 'physical_attributes',
            faceReferences: 'face_references',
            wardrobe: 'wardrobe',
            consistencyLocks: 'consistency_locks',
            voiceId: 'voice_id',
            voiceTimbre: 'voice_timbre'
        };

        const setClauses: any[] = [];
        const values = [characterId];
        let paramIndex = 2;

        for (const [key, val] of Object.entries(updates)) {
            if ((allowedFields as Record<string, string>)[key] && val !== undefined) {
                const dbCol = (allowedFields as Record<string, string>)[key];
                const finalVal = (typeof val === 'object' && !Array.isArray(val) || Array.isArray(val))
                    ? JSON.stringify(val)
                    : val;
                setClauses.push(`${dbCol} = $${paramIndex}`);
                values.push(finalVal);
                paramIndex++;
            }
        }

        if (setClauses.length === 0) return this.getCharacterById(characterId);

        setClauses.push(`updated_at = NOW()`);
        const query = `UPDATE storyboard_characters SET ${setClauses.join(', ')} WHERE id = $1 RETURNING *;`;
        const res = await pool.query(query, values);
        return res.rows[0] || null;
    }

    async deleteCharacter(characterId: any) {
        const res = await pool.query('DELETE FROM storyboard_characters WHERE id = $1 RETURNING *;', [characterId]);
        return res.rows[0] || null;
    }

    // Character Outfits
    async createCharacterOutfit({ characterId, name, description, style, colorPalette, referenceImageUrl }: any) {
        const id = `outfit_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
        const query = `
            INSERT INTO storyboard_character_outfits (id, character_id, name, description, style, color_palette, reference_image_url)
            VALUES ($1, $2, $3, $4, $5, $6, $7)
            RETURNING *;
        `;
        const res = await pool.query(query, [id, characterId, name, description || '', style || '', colorPalette || '', referenceImageUrl || null]);
        return res.rows[0];
    }

    async deleteCharacterOutfit(outfitId: any) {
        const res = await pool.query('DELETE FROM storyboard_character_outfits WHERE id = $1 RETURNING *;', [outfitId]);
        return res.rows[0] || null;
    }

    // ─── Locations ───
    async listLocations(storyboardId: any) {
        const query = `
            SELECT l.*,
                COALESCE(
                    json_agg(DISTINCT jsonb_build_object(
                        'id', v.id,
                        'name', v.name,
                        'environment_type', v.environment_type,
                        'lighting', v.lighting,
                        'description', v.description,
                        'reference_image_url', v.reference_image_url
                    )) FILTER (WHERE v.id IS NOT NULL), '[]'
                ) as variants
            FROM storyboard_locations l
            LEFT JOIN storyboard_location_variants v ON v.location_id = l.id
            WHERE l.storyboard_id = $1
            GROUP BY l.id
            ORDER BY l.created_at ASC;
        `;
        const res = await pool.query(query, [storyboardId]);
        return res.rows;
    }

    async createLocation(params: any) {
        const id = params.id || `loc_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
        const query = `
            INSERT INTO storyboard_locations (
                id, storyboard_id, user_id, name, type, time_of_day, weather, description,
                environment_details, reference_images, created_at, updated_at
            ) VALUES (
                $1, $2, $3, $4, $5, $6, $7, $8,
                $9, $10, NOW(), NOW()
            ) RETURNING *;
        `;
        const res = await pool.query(query, [
            id,
            params.storyboardId,
            params.userId || null,
            params.name,
            params.type || 'INT',
            params.timeOfDay || 'Day',
            params.weather || 'Clear',
            params.description || '',
            JSON.stringify(params.environmentDetails || {}),
            JSON.stringify(params.referenceImages || [])
        ]);
        return res.rows[0];
    }

    async updateLocation(locationId: any, updates: any) {
        const allowed: Record<string, string> = {
            name: 'name',
            type: 'type',
            timeOfDay: 'time_of_day',
            weather: 'weather',
            description: 'description',
            environmentDetails: 'environment_details',
            referenceImages: 'reference_images'
        };
        const setClauses: any[] = [];
        const values = [locationId];
        let idx = 2;
        for (const [k, v] of Object.entries(updates)) {
            if (allowed[k] && v !== undefined) {
                const finalVal = typeof v === 'object' ? JSON.stringify(v) : v;
                setClauses.push(`${allowed[k]} = $${idx}`);
                values.push(finalVal);
                idx++;
            }
        }
        if (setClauses.length === 0) return null;
        setClauses.push(`updated_at = NOW()`);
        const res = await pool.query(`UPDATE storyboard_locations SET ${setClauses.join(', ')} WHERE id = $1 RETURNING *;`, values);
        return res.rows[0] || null;
    }

    async deleteLocation(locationId: any) {
        const res = await pool.query('DELETE FROM storyboard_locations WHERE id = $1 RETURNING *;', [locationId]);
        return res.rows[0] || null;
    }

    async createLocationVariant({ locationId, name, environmentType, lighting, description, referenceImageUrl }: any) {
        const id = `locvar_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
        const query = `
            INSERT INTO storyboard_location_variants (id, location_id, name, environment_type, lighting, description, reference_image_url)
            VALUES ($1, $2, $3, $4, $5, $6, $7)
            RETURNING *;
        `;
        const res = await pool.query(query, [id, locationId, name, environmentType || 'INT', lighting || '', description || '', referenceImageUrl || null]);
        return res.rows[0];
    }

    async deleteLocationVariant(variantId: any) {
        const res = await pool.query('DELETE FROM storyboard_location_variants WHERE id = $1 RETURNING *;', [variantId]);
        return res.rows[0] || null;
    }

    // ─── Props ───
    async listProps(storyboardId: any) {
        const res = await pool.query('SELECT * FROM storyboard_props WHERE storyboard_id = $1 ORDER BY created_at ASC;', [storyboardId]);
        return res.rows;
    }

    async createProp(params: any) {
        const id = params.id || `prop_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
        const query = `
            INSERT INTO storyboard_props (id, storyboard_id, user_id, name, description, character_owner, color, material, size, reference_images, created_at, updated_at)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NOW(), NOW())
            RETURNING *;
        `;
        const res = await pool.query(query, [
            id,
            params.storyboardId,
            params.userId || null,
            params.name,
            params.description || '',
            params.characterOwner || '',
            params.color || '',
            params.material || '',
            params.size || '',
            JSON.stringify(params.referenceImages || [])
        ]);
        return res.rows[0];
    }

    async updateProp(propId: any, updates: any) {
        const allowed: Record<string, string> = {
            name: 'name',
            description: 'description',
            characterOwner: 'character_owner',
            color: 'color',
            material: 'material',
            size: 'size',
            referenceImages: 'reference_images'
        };
        const setClauses: any[] = [];
        const values = [propId];
        let idx = 2;
        for (const [k, v] of Object.entries(updates)) {
            if (allowed[k] && v !== undefined) {
                const finalVal = typeof v === 'object' ? JSON.stringify(v) : v;
                setClauses.push(`${allowed[k]} = $${idx}`);
                values.push(finalVal);
                idx++;
            }
        }
        if (setClauses.length === 0) return null;
        setClauses.push(`updated_at = NOW()`);
        const res = await pool.query(`UPDATE storyboard_props SET ${setClauses.join(', ')} WHERE id = $1 RETURNING *;`, values);
        return res.rows[0] || null;
    }

    async deleteProp(propId: any) {
        const res = await pool.query('DELETE FROM storyboard_props WHERE id = $1 RETURNING *;', [propId]);
        return res.rows[0] || null;
    }

    // ─── Character Variants (Costumes / Damage / Age) ───
    async listCharacterVariants(characterId: any) {
        const res = await pool.query(
            'SELECT * FROM character_variants WHERE character_id = $1 AND deleted_at IS NULL ORDER BY created_at ASC;',
            [characterId]
        );
        return res.rows;
    }

    async createCharacterVariant(params: any) {
        const id = params.id || `var_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
        const query = `
            INSERT INTO character_variants (id, character_id, variant_name, costume_description, damage_state, hair_variant, palette, reference_images, created_at, updated_at)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW(), NOW())
            RETURNING *;
        `;
        const res = await pool.query(query, [
            id,
            params.characterId,
            params.variantName || 'Hero Outfit',
            params.costumeDescription || '',
            params.damageState || 'pristine',
            params.hairVariant || '',
            params.palette || '',
            JSON.stringify(params.referenceImages || [])
        ]);
        return res.rows[0];
    }

    async deleteCharacterVariant(variantId: any) {
        const res = await pool.query('UPDATE character_variants SET deleted_at = NOW() WHERE id = $1 RETURNING *;', [variantId]);
        return res.rows[0] || null;
    }

    // ─── Vehicles ───
    async listVehicles(storyboardId: any) {
        const res = await pool.query(
            'SELECT * FROM storyboard_vehicles WHERE storyboard_id = $1 AND deleted_at IS NULL ORDER BY created_at ASC;',
            [storyboardId]
        );
        return res.rows;
    }

    async createVehicle(params: any) {
        const id = params.id || `veh_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
        const query = `
            INSERT INTO storyboard_vehicles (id, storyboard_id, user_id, name, vehicle_type, description, driver_owner, color, weapons_or_mods, reference_images, created_at, updated_at)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NOW(), NOW())
            RETURNING *;
        `;
        const res = await pool.query(query, [
            id,
            params.storyboardId,
            params.userId || null,
            params.name,
            params.vehicleType || 'Ground',
            params.description || '',
            params.driverOwner || '',
            params.color || '',
            params.weaponsOrMods || '',
            JSON.stringify(params.referenceImages || [])
        ]);
        return res.rows[0];
    }

    async deleteVehicle(vehicleId: any) {
        const res = await pool.query('UPDATE storyboard_vehicles SET deleted_at = NOW() WHERE id = $1 RETURNING *;', [vehicleId]);
        return res.rows[0] || null;
    }

    // ─── Creatures & Key Assets ───
    async listCreaturesAssets(storyboardId: any) {
        const res = await pool.query(
            'SELECT * FROM storyboard_creatures_assets WHERE storyboard_id = $1 AND deleted_at IS NULL ORDER BY created_at ASC;',
            [storyboardId]
        );
        return res.rows;
    }

    async createCreatureAsset(params: any) {
        const id = params.id || `asset_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
        const query = `
            INSERT INTO storyboard_creatures_assets (id, storyboard_id, user_id, name, category, scale, description, vfx_requirements, reference_images, created_at, updated_at)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW(), NOW())
            RETURNING *;
        `;
        const res = await pool.query(query, [
            id,
            params.storyboardId,
            params.userId || null,
            params.name,
            params.category || 'Creature',
            params.scale || 'Humanoid',
            params.description || '',
            params.vfxRequirements || '',
            JSON.stringify(params.referenceImages || [])
        ]);
        return res.rows[0];
    }

    async deleteCreatureAsset(assetId: any) {
        const res = await pool.query('UPDATE storyboard_creatures_assets SET deleted_at = NOW() WHERE id = $1 RETURNING *;', [assetId]);
        return res.rows[0] || null;
    }
}

export default new BibleRepository();
