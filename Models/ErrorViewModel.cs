using Base.Services;
using System;

namespace DemoAdm.Models
{
    public class ErrorViewModel
    {
        public string RequestId { get; set; } = "";

        public bool ShowRequestId => !_Str.IsEmpty(RequestId);
    }
}
