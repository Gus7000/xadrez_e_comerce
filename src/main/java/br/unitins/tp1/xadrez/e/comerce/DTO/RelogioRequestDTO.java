package br.unitins.tp1.xadrez.e.comerce.DTO;

import org.eclipse.microprofile.openapi.annotations.media.Schema;

import com.fasterxml.jackson.annotation.JsonSubTypes;
import com.fasterxml.jackson.annotation.JsonTypeInfo;

@JsonTypeInfo(use = JsonTypeInfo.Id.NAME, include = JsonTypeInfo.As.PROPERTY, property = "tipo")
@JsonSubTypes({
    @JsonSubTypes.Type(value = RelogioDigitalRequestDTO.class, name = "DIGITAL"),
    @JsonSubTypes.Type(value = RelogioAnalogicoRequestDTO.class, name = "ANALOGICO")
})
@Schema(
    description = "Selecione o tipo de relógio para ver a estrutura correta do JSON.",
    discriminatorProperty = "tipo",
    oneOf = { RelogioDigitalRequestDTO.class, RelogioAnalogicoRequestDTO.class }
)
public interface RelogioRequestDTO {
    String modelo();
    String dimensoes();
    Long fabricanteId();
}
