import bibleRepository from '../repositories/bibleRepository.js';

export class BibleService {
    // Characters
    async listCharacters(storyboardId: any) {
        return bibleRepository.listCharacters(storyboardId);
    }

    async createCharacter(storyboardId: any, data: any, user: any) {
        return bibleRepository.createCharacter({
            ...data,
            storyboardId,
            userId: user?.id
        });
    }

    async updateCharacter(characterId: any, updates: any) {
        return bibleRepository.updateCharacter(characterId, updates);
    }

    async deleteCharacter(characterId: any) {
        return bibleRepository.deleteCharacter(characterId);
    }

    async createCharacterOutfit(characterId: any, data: any) {
        return bibleRepository.createCharacterOutfit({
            ...data,
            characterId
        });
    }

    async deleteCharacterOutfit(outfitId: any) {
        return bibleRepository.deleteCharacterOutfit(outfitId);
    }

    // Locations
    async listLocations(storyboardId: any) {
        return bibleRepository.listLocations(storyboardId);
    }

    async createLocation(storyboardId: any, data: any, user: any) {
        return bibleRepository.createLocation({
            ...data,
            storyboardId,
            userId: user?.id
        });
    }

    async updateLocation(locationId: any, updates: any) {
        return bibleRepository.updateLocation(locationId, updates);
    }

    async deleteLocation(locationId: any) {
        return bibleRepository.deleteLocation(locationId);
    }

    async createLocationVariant(locationId: any, data: any) {
        return bibleRepository.createLocationVariant({
            ...data,
            locationId
        });
    }

    async deleteLocationVariant(variantId: any) {
        return bibleRepository.deleteLocationVariant(variantId);
    }

    // Props
    async listProps(storyboardId: any) {
        return bibleRepository.listProps(storyboardId);
    }

    async createProp(storyboardId: any, data: any, user: any) {
        return bibleRepository.createProp({
            ...data,
            storyboardId,
            userId: user?.id
        });
    }

    async updateProp(propId: any, updates: any) {
        return bibleRepository.updateProp(propId, updates);
    }

    async deleteProp(propId: any) {
        return bibleRepository.deleteProp(propId);
    }

    // Character Variants
    async listCharacterVariants(characterId: any) {
        return bibleRepository.listCharacterVariants(characterId);
    }

    async createCharacterVariant(characterId: any, data: any) {
        return bibleRepository.createCharacterVariant({
            ...data,
            characterId
        });
    }

    async deleteCharacterVariant(variantId: any) {
        return bibleRepository.deleteCharacterVariant(variantId);
    }

    // Vehicles
    async listVehicles(storyboardId: any) {
        return bibleRepository.listVehicles(storyboardId);
    }

    async createVehicle(storyboardId: any, data: any, user: any) {
        return bibleRepository.createVehicle({
            ...data,
            storyboardId,
            userId: user?.id
        });
    }

    async deleteVehicle(vehicleId: any) {
        return bibleRepository.deleteVehicle(vehicleId);
    }

    // Creatures & Key Assets
    async listCreaturesAssets(storyboardId: any) {
        return bibleRepository.listCreaturesAssets(storyboardId);
    }

    async createCreatureAsset(storyboardId: any, data: any, user: any) {
        return bibleRepository.createCreatureAsset({
            ...data,
            storyboardId,
            userId: user?.id
        });
    }

    async deleteCreatureAsset(assetId: any) {
        return bibleRepository.deleteCreatureAsset(assetId);
    }
}

export default new BibleService();
