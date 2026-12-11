package com.hassan.tracker.web;

import com.hassan.tracker.dto.Dtos.AssistantReply;
import com.hassan.tracker.dto.Dtos.AssistantRequest;
import com.hassan.tracker.service.AssistantService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/assistant")
@RequiredArgsConstructor
public class AssistantController {
    private final AssistantService assistant;

    @PostMapping("/chat")
    public AssistantReply chat(@Valid @RequestBody AssistantRequest r) { return assistant.chat(r); }
}
